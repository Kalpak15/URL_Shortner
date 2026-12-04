const {OAuth2Client} = require('google-auth-library');
const {google} = require('googleapis');
const User = require("../models/User")
const jwt = require("jsonwebtoken");
require("dotenv").config(); 

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const callBackController = async(req,res) =>{
    try{
        const {state ,code, error} = req.query
        const storedState = req.session.state;
        const isProduction = process.env.NODE_ENV === 'production';
        if(error){
            console.log(error)
            return res.status(400).json({
                success:false,
                message:error
            })
        }

        console.log("state is :",state)
        console.log("code is :",code)
        
        if(!state || !code || !storedState){
            return res.status(400).json({
                success:false,
                message:"Missing required parameters or session state"
            })
        }

        if(state!==storedState){
            return res.status(400).json({
                success:false,
                message:"Invalid state parameter"
            })
        }

        let { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        console.log("Tokens received:", tokens);
         


        const client = new OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,  
        });

        console.log("Ticket:", ticket);
        
        const payload = ticket.getPayload();
        
        console.log("payload:", payload);
        
        const userid = payload['sub'];
        console.log(userid)
        
        

        const {email,name,picture} = payload
        
        
        const  UserInfo = await User.findOneAndUpdate(

            {googleId: userid},
            { 
                $set:{
                    googleId: userid,
                    email: email,
                    first_name: name,
                    profilePicture: picture
                }
            },
            {   returnDocument: 'after', 
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true 
            }
        )

        console.log("User Info is :",UserInfo)

        let jsontoken;
        secretKey = process.env.JWT_SECRET
        options = {
            expiresIn: '9h'
        }

       
        let JsonTokenpayload = {
            userid:UserInfo._id,
            email:UserInfo.email,
            name:UserInfo.first_name,
        }

        jsontoken = jwt.sign(JsonTokenpayload, secretKey, options)
            
        console.log("the jsontoken is :",jsontoken);
            
        const cookieOption={
            httpOnly: true, 
            secure: isProduction,
            sameSite: 'strict', 
            path: '/',
            maxAge: 360000000 
        };

        return res.status(200)
        .cookie('auth_token',jsontoken,cookieOption)
        .json({
            success:true,
            data:UserInfo,
            token:jsontoken
        })
    }    
    catch(error){
        console.error("Error creating user:", error);
        return res.status(500).json({
            success:false,
            message:"Error creating user"
        })
    }
}
    

module.exports = {callBackController}
