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

module.exports = {getAllUrlInfo,getUrlInfo}
module.exports = {getAllUrlInfo,getUrlInfo,getUserAllUrlInfo,deleteUserInfo,deleteUserURL,updateUserURL}