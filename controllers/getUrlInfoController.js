const shortURL = require("../models/ShortUrl")
require("dotenv").config()
// for all documents
const getAllUrlInfo = async(req,res)=>{
     
    try{
    
        const info = await shortURL.find()
        console.log(info)
        if(info.length>0){
            return res.status(200).json({
                success:true,
                data:info,
                message:"All url's info"
            })
        }
  
        
        return res.status(404).json({
            message:"Not a single document found"
        })
        

    }
    catch(error){
        
        return res.status(500).json({
            success:false,
            message:"Internal Server Error"
        })
    }

}


// fetch for single document according to shortcode
const getUrlInfo = async(req,res)=>{
     
    try{
        
        const {shortcode}  = req.params
        
        const info = await shortURL.findOne({shortCode:shortcode})
        
        if(info===null){
            return res.status(404).json({
                success:false,
                message:"The url info for given shortcode is not present"
            })
        }
        
        
        return res.status(200).json({
            success:true,
            data:info,
            message:"The url for shortcode is found"
        })


    }
    catch(error){
        
        return res.status(500).json({
            success:false,
            message:"Internal Server Error"
        })
    }

} 



// fetch all documents for particular user
const getUserAllUrlInfo = async(req,res)=>{
     
    try{
        
        const userId  = req.userid
        
        console.log(`The user id is ${userId}`)

        const info = await shortURL.find({userId:userId})
        
        console.log(info)

        if(info===null){
            return res.status(404).json({
                success:false,
                message:"The url info for given shortcode is not present"
            })
        }
        
        
        return res.status(200).json({
            success:true,
            data:info,
            message:"The url for shortcode is found"
        })


    }
    catch(error){
        
        return res.status(500).json({
            success:false,
            message:"Internal Server Error"
        })
    }

} 

// delete all documents for particular user
const deleteUserInfo = async(req,res)=>{
     
    try{
          const userId  = req.userid
          const info = await shortURL.deleteMany({userId:userId})
          console.log(info)
          return res.status(200).json({
            success:true,
            message:"All documents for the user are deleted"
          })


    }
    catch(error){
        return res.status(500).json({
            success:false,
            message:"Internal Server Error",
            error:error.message
        })
    }
}

const deleteUserURL = async(req,res)=>{
    try{
        const userId  = req.userid
        const {shortcode} = req.params
        console.log(`The user id is ${userId}`)
        console.log(`The shortcode is ${shortcode}`)
        const info = await shortURL.findOneAndDelete({userId:userId, shortCode:shortcode})
        if(!info){
            return res.status(404).json({
                success:false,
                message:"The url info for given shortcode is not present"
            })
        }
        return res.status(200).json({
            success:true,
            message:"The url info for given shortcode is deleted"
        })
    }
    catch(error){
        return res.status(500).json({
            success:false,
            message:"Internal Server Error",
            error:error.message
        })
    }
}


const updateUserURL = async (req, res) => {
    try{
        const { id } = req.params;
        const { customAlias } = req.body;

        //  Validate input
        if (customAlias === undefined || customAlias === null) {
            return res.status(400).json({
                success: false,
                message: "Custom alias is required"
            });
        }

        if (typeof customAlias !== "string") {
            return res.status(400).json({
                success: false,
                message: "Custom alias must be a string"
            });
        }

        //  Normalize alias (remove leading/trailing spaces)
        const alias = customAlias.trim();

        if (!alias) {
            return res.status(400).json({
                success: false,
                message: "Custom alias cannot be empty"
            });
        }

        //  Validate alias format
        const aliasRegex = /^[a-zA-Z0-9_-]{3,30}$/;

        if (!aliasRegex.test(alias)) {
            return res.status(400).json({
                success: false,
                message: "Alias must contain 3-30 characters (letters, numbers, - and _)"
            });
        }


        // Check ownership
        const url = await shortURL.findOne({
            _id: id,
            userId: req.userid
        });

        if (!url) {
            return res.status(404).json({
                success: false,
                message: "URL not found or unauthorized"
            });
        }

        //  Check if alias is unchanged
        if (url.shortCode === alias) {
            return res.status(200).json({
                success: true,
                message: "No changes made",
                data: url
            });
        }

        //  Check alias availability (case-sensitive)

        const existingAlias = await shortURL.findOne({
            shortCode: alias,
        });
        
        
        if (existingAlias) {
            return res.status(409).json({
                success: false,
                message: "Custom alias already taken"
            });
        }
        
        //  Update alias
        const shorturl = `${process.env.SHORT_URL}/${alias}` 
        console.log(`The new short url is ${shorturl}`)
        url.shortCode = alias;
        url.ShortURL = shorturl;
        await url.save();

        return res.status(200).json({
            success: true,
            message: "Custom alias updated successfully",
            data: url
        });

    } catch (error) {

        //  Handle duplicate key error
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Custom alias already taken"
            });
        }

        console.error("Edit custom URL error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};




module.exports = {getAllUrlInfo,getUrlInfo,getUserAllUrlInfo,deleteUserInfo,deleteUserURL,updateUserURL}