const express = require('express')

const router = express.Router();


const {getAllUrlInfo,getUrlInfo,getUserAllUrlInfo,deleteUserInfo,deleteUserURL,updateUserURL} = require("../controllers/getUrlInfoController")
const {setUrlExpiry,deactivateUrl,activateUrl,getUrlStatus} = require("../controllers/urlLifecycleController")
const {authMiddleware} = require("../middleware/auth")

router.get("/info",getAllUrlInfo); // get all url info for all users
router.get("/info/:shortcode",getUrlInfo); // get url info for specific shortcode



// User specific routes
// get all url info for a particular user
router.get("/alluserUrlinfo",authMiddleware,getUserAllUrlInfo);
router.get("/info/:userId",getUserAllUrlInfo); // get all info created by user.






// delete url__info for particular user
router.delete("/delete",authMiddleware,deleteUserInfo)
router.delete("/delete/:shortcode",authMiddleware,deleteUserURL) // delete particular url of info


// Update Short Url
router.patch("/update/:id",authMiddleware,updateUserURL)



// Lifetime of the url
router.patch("/:id/expiry",authMiddleware,setUrlExpiry) // add Expiry date to the url
router.patch("/:id/deactivate",authMiddleware,deactivateUrl) // add duration to the url
router.patch("/:id/activate",authMiddleware,activateUrl) // reactivate the url
router.get("/:id/status",authMiddleware,getUrlStatus) // status of the url

module.exports = router