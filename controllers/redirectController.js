const ShortUrl = require('../models/ShortUrl');
const Click = require('../models/Click');
const { UAParser } = require('ua-parser-js');
const geoip = require('geoip-lite');
const crypto = require('crypto');
// Identify device
const getDevice = (userAgent) => {

    if (!userAgent) {
        return 'Unknown';
    }

    const parser = new UAParser(userAgent);
    const deviceType = parser.getDevice().type;

    if (deviceType === 'mobile') {
        return 'Mobile';
    }

    if (deviceType === 'tablet') {
        return 'Tablet';
    }

    return 'Desktop';
};


// Identify referrer
const getReferrer = (referer) => {

    if (!referer) {
        return 'Direct';
    }

    try {

        const hostname = new URL(referer).hostname.toLowerCase();

        if (hostname === 'linkedin.com' ||
            hostname.endsWith('.linkedin.com')) {
            return 'LinkedIn';
        }

        if (hostname === 'whatsapp.com' ||
            hostname.endsWith('.whatsapp.com') ||
            hostname === 'wa.me') {
            return 'WhatsApp';
        }

        if (hostname === 'instagram.com' ||
            hostname.endsWith('.instagram.com')) {
            return 'Instagram';
        }

        return 'Other';

    } catch (error) {
        return 'Other';
    }
};

// for country identification
const getCountry = (ip) => {

    if (!ip) {
        return 'Unknown';
    }

    // Handle IPv4-mapped IPv6 addresses
    if (ip.startsWith('::ffff:')) {
        ip = ip.substring(7);
    }

    const geo = geoip.lookup(ip);

    if (!geo || !geo.country) {
        return 'Unknown';
    }

    return geo.country;
};


const getVisitorHash = (visitorId) => {
    if (!visitorId) {
        return null;
    }

    return crypto
        .createHmac('sha256', process.env.VISITOR_HASH_SECRET)
        .update(visitorId)
        .digest('hex');
};


const RedirectUrl = async (req, res) => {

    try {

      
        const shortcode = req.params.url;

      
        const fullInfo = await ShortUrl.findOne({
            shortCode: shortcode
        });

        if (!fullInfo) {
            return res.status(404).json({
                success: false,
                message: 'Short URL not found'
            });
        }

       
        if (fullInfo.isActive !== true || (fullInfo.expiresAt && fullInfo.expiresAt <= new Date())){
            return res.status(410).json({
                success: false,
                message: 'Short URL is inactive or expired'
            });
        }

        //  Extract visitor information
        const userAgent = req.get('user-agent');
        const referer = req.get('referer');

        const device = getDevice(userAgent);
        const referrer = getReferrer(referer);

        const ip = req.ip;
        const country = getCountry(ip);   // for localhost it is unoknown, for public IP it will give country code

        // Country and visitor identification
        let visitorId = req.cookies.visitor_id;

        if (!visitorId) {
            visitorId = crypto.randomUUID();

            res.cookie('visitor_id', visitorId, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 365 * 24 * 60 * 60 * 1000,
                path: '/'
            });
     }

        // Generate visitor hash
        const visitorHash = getVisitorHash(visitorId);

        

        //  Increment clickCount only if URL is still active and not expired.
        const updatedUrl = await ShortUrl.findOneAndUpdate(
            {
                _id: fullInfo._id,
                isActive: true,
                $or: [
                    { expiresAt: null },
                    { expiresAt: { $gt: new Date() } }
                ]
            },
            {
                $inc: {
                    clickCount: 1
                }
            },
            {
                returnDocument: 'after' 
            }
        );

        if (!updatedUrl) {
            return res.status(410).json({
                success: false,
                message: 'Short URL is inactive or expired'
            });
        }

        
        await Click.create({

            shortUrlId: updatedUrl._id,

            clickedAt: new Date(),

            referrer: referrer,

            device: device,

            country: country,

            visitorHash: visitorHash

        });
        
        return res.redirect(302, updatedUrl.originalUrl);

    } catch (error) {

        console.error('Redirect Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal Server Error'
        });

    }

};

module.exports = {RedirectUrl};
