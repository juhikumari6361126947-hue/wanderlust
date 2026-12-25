const express = require("express");

const router = express.Router({
    mergeParams: true
});

const Listing = require("../models/listing.js");
const Review = require("../models/review.js");

const {
    isLoggedIn,
    validateReview
} = require("../middleware.js");


// Async Error Handler

const wrapAsync = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};


// 1. CREATE REVIEW
// POST /listings/:id/reviews

router.post(
    "/",
    isLoggedIn,
    validateReview,
    wrapAsync(async (req, res) => {

        const { id } = req.params;

        const listing = await Listing.findById(id);

        if (!listing) {
            req.flash("error", "Listing not found!");
            return res.redirect("/listings");
        }

        const newReview = new Review(req.body.review);

        newReview.author = req.user._id;

        await newReview.save();

        listing.reviews.push(newReview._id);

        await listing.save();

        req.flash("success", "New Review Added Successfully!");

        res.redirect(`/listings/${id}`);

    })
);


// 2. DELETE REVIEW
// DELETE /listings/:id/reviews/:reviewId

router.delete(
    "/:reviewId",
    isLoggedIn,
    wrapAsync(async (req, res) => {

        const { id, reviewId } = req.params;

        const review = await Review.findById(reviewId);

        if (!review) {
            req.flash("error", "Review not found!");
            return res.redirect(`/listings/${id}`);
        }

        // Check Review Author

        if (!review.author.equals(req.user._id)) {

            req.flash(
                "error",
                "You are not authorized to delete this review!"
            );

            return res.redirect(`/listings/${id}`);
        }

        await Listing.findByIdAndUpdate(id, {
            $pull: {
                reviews: reviewId
            }
        });

        await Review.findByIdAndDelete(reviewId);

        req.flash("success", "Review Deleted Successfully!");

        res.redirect(`/listings/${id}`);

    })
);


module.exports = router;