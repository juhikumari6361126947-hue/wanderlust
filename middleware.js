const Listing = require("./models/listing.js");
const Review = require("./models/review.js");
const ExpressError = require("./utils/ExpressError.js");


// ================= 1. LOGIN MIDDLEWARE =================

const isLoggedIn = (req, res, next) => {

    if (!req.isAuthenticated()) {

        req.session.redirectUrl = req.originalUrl;

        req.flash("error", "You must be logged in!");

        return res.redirect("/login");
    }

    next();
};


// ================= 2. SAVE REDIRECT URL =================

const saveRedirectUrl = (req, res, next) => {

    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }

    next();
};


// ================= 3. OWNER MIDDLEWARE =================

const isOwner = async (req, res, next) => {

    try {

        const { id } = req.params;

        const listing = await Listing.findById(id);

        if (!listing) {
            req.flash("error", "Listing not found!");
            return res.redirect("/listings");
        }

        if (!listing.owner || !listing.owner.equals(req.user._id)) {

            req.flash("error", "You are not authorized!");

            return res.redirect(`/listings/${id}`);
        }

        next();

    } catch (err) {
        next(err);
    }
};


// ================= 4. VALIDATE LISTING =================

const validateListing = (req, res, next) => {

    next();

};


// ================= 5. VALIDATE REVIEW =================

const validateReview = (req, res, next) => {

    next();

};


// ================= 6. REVIEW AUTHOR MIDDLEWARE =================

const isReviewAuthor = async (req, res, next) => {

    try {

        const { id, reviewId } = req.params;

        const review = await Review.findById(reviewId);

        if (!review) {
            req.flash("error", "Review not found!");
            return res.redirect(`/listings/${id}`);
        }

        if (!review.author || !review.author.equals(req.user._id)) {

            req.flash("error", "You are not authorized to delete this review!");

            return res.redirect(`/listings/${id}`);
        }

        next();

    } catch (err) {
        next(err);
    }
};


// ================= EXPORT ALL MIDDLEWARE =================

module.exports = {
    isLoggedIn,
    saveRedirectUrl,
    isOwner,
    validateListing,
    validateReview,
    isReviewAuthor
};