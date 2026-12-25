
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");

const {
    isLoggedIn,
    isOwner,
    validateListing
} = require("../middleware.js");

const listingController = require("../controllers/listing.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");

const mbxGeocoding = require(
    "@mapbox/mapbox-sdk/services/geocoding"
);

const upload = multer({ storage });


// ========================================
// ASYNC ERROR HANDLING
// ========================================

const wrapAsync = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};


// ========================================
// MAPBOX GEOCODING FUNCTION
// ========================================

const getCoordinates = async (location, country) => {

    const mapToken = process.env.MAP_TOKEN?.trim();

    if (!mapToken || !mapToken.startsWith("pk.")) {
        throw new Error("Invalid Mapbox token!");
    }

    const geocodingClient = mbxGeocoding({
        accessToken: mapToken
    });

    const response = await geocodingClient
        .forwardGeocode({
            query: `${location}, ${country}`,
            limit: 1
        })
        .send();

    const features = response.body.features || [];

    if (
        features.length === 0 ||
        !features[0].geometry ||
        !features[0].geometry.coordinates
    ) {
        throw new Error("Location not found!");
    }

    return features[0].geometry.coordinates;
};


// ========================================
// 1. INDEX ROUTE
// GET /listings
// ========================================

router.get(
    "/",
    wrapAsync(async (req, res) => {

        const allListings = await Listing.find({})
            .populate("owner")
            .populate("reviews");

        res.render("listings/index.ejs", {
            allListings
        });

    })
);


// ========================================
// 2. NEW LISTING FORM
// GET /listings/new
// ========================================

router.get(
    "/new",
    isLoggedIn,
    (req, res) => {

        res.render("listings/new.ejs");

    }
);


// ========================================
// 3. CREATE LISTING
// POST /listings
// ========================================

router.post(
    "/",
    isLoggedIn,
    upload.single("image"),
    validateListing,
    wrapAsync(listingController.createListing)
);


// ========================================
// 4. SHOW LISTING
// GET /listings/:id
// ========================================

router.get(
    "/:id",
    wrapAsync(async (req, res) => {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {

            req.flash("error", "Invalid Listing ID!");

            return res.redirect("/listings");

        }

        const listing = await Listing.findById(id)
            .populate("owner")
            .populate({
                path: "reviews",
                populate: {
                    path: "author"
                }
            });

        if (!listing) {

            req.flash(
                "error",
                "Listing you requested does not exist!"
            );

            return res.redirect("/listings");

        }

        // Debugging
        console.log("SHOW LISTING ID:", id);
        console.log("SHOW LISTING TITLE:", listing.title);
        console.log("SHOW LISTING GEOMETRY:", listing.geometry);

        res.render("listings/show.ejs", {
            listing
        });

    })
);


// ========================================
// 5. EDIT LISTING FORM
// GET /listings/:id/edit
// ========================================

router.get(
    "/:id/edit",
    isLoggedIn,
    isOwner,
    wrapAsync(async (req, res) => {

        const { id } = req.params;

        const listing = await Listing.findById(id);

        if (!listing) {

            req.flash("error", "Listing not found!");

            return res.redirect("/listings");

        }

        res.render("listings/edit.ejs", {
            listing
        });

    })
);


// ========================================
// 6. UPDATE LISTING
// PUT /listings/:id
// ========================================

router.put(
    "/:id",
    isLoggedIn,
    isOwner,
    upload.single("image"),
    validateListing,
    wrapAsync(async (req, res) => {

        const { id } = req.params;
        const formData = req.body.listing;

        if (
            !formData ||
            !formData.location ||
            !formData.country
        ) {

            req.flash(
                "error",
                "Location and country are required!"
            );

            return res.redirect(`/listings/${id}/edit`);

        }

        const listing = await Listing.findById(id);

        if (!listing) {

            req.flash("error", "Listing not found!");

            return res.redirect("/listings");

        }

        // Update listing details
        listing.title = formData.title;
        listing.description = formData.description;
        listing.price = formData.price;
        listing.location = formData.location;
        listing.country = formData.country;

        // Preserve existing owner
        if (!listing.owner) {
            listing.owner = req.user._id;
        }

        // Update image if new image uploaded
        if (req.file) {

            listing.image = {
                url: req.file.path,
                filename: req.file.filename
            };

        }

        // Generate Mapbox coordinates
        const coordinates = await getCoordinates(
            formData.location,
            formData.country
        );

        listing.geometry = {
            type: "Point",
            coordinates: coordinates
        };

        // Save updated listing
        await listing.save();

        req.flash(
            "success",
            "Listing Updated Successfully!"
        );

        return res.redirect(`/listings/${listing._id}`);

    })
);


// ========================================
// 7. DELETE LISTING
// DELETE /listings/:id
// ========================================

router.delete(
    "/:id",
    isLoggedIn,
    isOwner,
    wrapAsync(async (req, res) => {

        const { id } = req.params;

        const deletedListing = await Listing.findByIdAndDelete(id);

        if (!deletedListing) {

            req.flash("error", "Listing not found!");

            return res.redirect("/listings");

        }

        req.flash(
            "success",
            "Listing Deleted Successfully!"
        );

        return res.redirect("/listings");

    })
);


// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;

