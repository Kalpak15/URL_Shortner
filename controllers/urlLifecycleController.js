
const mongoose = require("mongoose");
const shortUrl = require("../models/ShortUrl");

const setUrlExpiry = async (req, res) => {
    try {
        //  Extract request data
        const urlId = req.params.id;
        const userId = req.userid;
        const { expiresAt, duration } = req.body;

        //  Validate required fields
        if (!urlId) {
            return res.status(400).json({
                success: false,
                message: "URL ID is required"
            });
        }

        //  Validate URL ID
        if (!mongoose.isValidObjectId(urlId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid URL ID"
            });
        }

        //  Ensure exactly one expiry option is provided
        const hasExpiresAt = expiresAt !== undefined && expiresAt !== null;
        const hasDuration = duration !== undefined && duration !== null;

        if (hasExpiresAt === hasDuration) {
            return res.status(400).json({
                success: false,
                message: "Provide either expiresAt or duration, not both"
            });
        }

        let expiryDate;

        //  Handle predefined duration
        if (hasDuration) {

            if (typeof duration !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Duration must be a string"
                });
            }

            const allowedDurations = {
                "1h": 60 * 60 * 1000,
                "6h": 6 * 60 * 60 * 1000,
                "24h": 24 * 60 * 60 * 1000,
                "7d": 7 * 24 * 60 * 60 * 1000,
                "30d": 30 * 24 * 60 * 60 * 1000
            };

            if (!Object.prototype.hasOwnProperty.call(allowedDurations, duration)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid duration. Allowed values: 1h, 6h, 24h, 7d, 30d"
                });
            }

            // Calculate expiry date from current time
            expiryDate = new Date(Date.now() + allowedDurations[duration]);
        }

        //  Handle custom expiry date
        if (hasExpiresAt) {

            if (typeof expiresAt !== "string" || !expiresAt.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Expiry date must be a valid date string"
                });
            }

            const isoDateRegex =
                /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

            if (!isoDateRegex.test(expiresAt)) {
                return res.status(400).json({
                    success: false,
                    message: "Provide an ISO 8601 date with timezone"
                });
            }

            expiryDate = new Date(expiresAt);

            if (Number.isNaN(expiryDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid expiry date"
                });
            }
        }

        //  Check expiry date is in the future
        if (expiryDate <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Expiry date must be in the future"
            });
        }

        //  Verify URL ownership
        const url = await shortUrl.findOne({
            _id: urlId,
            userId: userId
        });

        if (!url) {
            return res.status(404).json({
                success: false,
                message: "URL not found or unauthorized"
            });
        }

        //  Update expiry date
        url.expiresAt = expiryDate;

        await url.save();

        //  Return successful response
        return res.status(200).json({
            success: true,
            message: "URL expiry date updated successfully",
            data: {
                id: url._id,
                shortCode: url.shortCode,
                expiresAt: url.expiresAt
            }
        });

    } catch (error) {
        console.error("Set URL expiry error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};



//deactivate url
const deactivateUrl = async (req, res) => {
    try {
     
        const urlId = req.params.id;
        const userId = req.userid;
        const { reason } = req.body;

        //  Validate URL ID
        if (!urlId) {
            return res.status(400).json({
                success: false,
                message: "URL ID is required"
            });
        }

        //  Validate reason (optional field)
        if (reason !== undefined && typeof reason !== "string") {
            return res.status(400).json({
                success: false,
                message: "Reason must be a string"
            });
        }

        if (reason && reason.trim().length > 200) {
            return res.status(400).json({
                success: false,
                message: "Reason cannot exceed 200 characters"
            });
        }

        //  Find URL and verify ownership
        const url = await shortUrl.findOne({
            _id: urlId,
            userId: userId
        });

        if (!url) {
            return res.status(404).json({
                success: false,
                message: "URL not found or unauthorized"
            });
        }

        // Check whether URL is already deactivated
        if (url.isActive === false) {
            return res.status(400).json({
                success: false,
                message: "URL is already deactivated"
            });
        }

        //  Check whether URL has already expired
        if (url.expiresAt && url.expiresAt <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "URL has already expired"
            });
        }

        //  Deactivate URL
        url.isActive = false;
        url.deactivatedAt = new Date();
        url.deactivationReason = reason?.trim() || null;

        //  Save changes
        await url.save();

        //  Return response
        return res.status(200).json({
            success: true,
            message: "URL deactivated successfully",
            data: {
                id: url._id,
                shortCode: url.shortCode,
                isActive: url.isActive,
                deactivatedAt: url.deactivatedAt,
                deactivationReason: url.deactivationReason
            }
        });

    } catch (error) {
        console.error("Deactivate URL error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};



const activateUrl = async (req, res) => {
    try {
       
        const urlId = req.params.id;
        const userId = req.userid;

        //  Validate URL ID
        if (!urlId) {
            return res.status(400).json({
                success: false,
                message: "URL ID is required"
            });
        }

        if (!mongoose.isValidObjectId(urlId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid URL ID"
            });
        }

        //  Find URL and verify ownership
        const url = await shortUrl.findOne({
            _id: urlId,
            userId: userId
        });

        if (!url) {
            return res.status(404).json({
                success: false,
                message: "URL not found or unauthorized"
            });
        }

        //  Check whether URL has expired
        if (url.expiresAt && url.expiresAt <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Cannot reactivate an expired URL. Please update its expiry date first."
            });
        }

        //  Check whether URL is already active
        if (url.isActive === true) {
            return res.status(400).json({
                success: false,
                message: "URL is already active"
            });
        }

        //  Reactivate URL
        url.isActive = true;
        url.deactivatedAt = null;
        url.deactivationReason = null;

        // 7. Save changes
        await url.save();

        // 8. Return successful response
        return res.status(200).json({
            success: true,
            message: "URL reactivated successfully",
            data: {
                id: url._id,
                shortCode: url.shortCode,
                isActive: url.isActive,
                deactivatedAt: url.deactivatedAt,
                expiresAt: url.expiresAt
            }
        });

    } catch (error) {
        console.error("Activate URL error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};




const getUrlStatus = async (req, res) => {
    try {
    
        const urlId = req.params.id;
        const userId = req.userid;

        //  Validate URL ID
        if (!mongoose.isValidObjectId(urlId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid URL ID"
            });
        }



        //  Find URL belonging to the logged-in user
        const url = await shortUrl.findOne({
            _id: urlId,
            userId: userId
        });

        if (!url) {
            return res.status(404).json({
                success: false,
                message: "URL not found"
            });
        }

        console.log("URL found:", url);

        // Determine URL lifecycle status
        let status;

        const currentDate = new Date();

        if (url.expiresAt && url.expiresAt <= currentDate) {
            status = "expired";
        }
        else if (url.isActive === false) {
            status = "deactivated";
        }
        else if (url.expiresAt === null) {
            status = "permanent";
        }
        else {
            status = "active";
        }

        //  Send response
        return res.status(200).json({
            success: true,
            data: {
                shortCode: url.shortCode,
                status: status,
                isActive: url.isActive,
                expiresAt: url.expiresAt
            }
        });

    }
    catch (error) {
        console.error("Get URL status error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};





module.exports = { setUrlExpiry, deactivateUrl, activateUrl, getUrlStatus};
