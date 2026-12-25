const express = require("express");

const router = express.Router();

const passport = require("passport");

const User = require("../models/user.js");


// Async Error Handler

const wrapAsync = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};


// 1. SIGNUP FORM
// GET /signup

router.get("/signup", (req, res) => {

    res.render("users/signup.ejs");

});


// 2. SIGNUP POST
// POST /signup

router.post(
    "/signup",
    wrapAsync(async (req, res, next) => {

        try {

            const { username, email, password } = req.body;

            const newUser = new User({
                email,
                username
            });

            const registeredUser = await User.register(
                newUser,
                password
            );

            req.login(registeredUser, (err) => {

                if (err) {
                    return next(err);
                }

                req.flash(
                    "success",
                    "Welcome to Wanderlust!"
                );

                res.redirect("/listings");

            });

        } catch (err) {

            req.flash("error", err.message);

            res.redirect("/signup");

        }

    })
);


// 3. LOGIN FORM
// GET /login

router.get("/login", (req, res) => {

    res.render("users/login.ejs");

});


// 4. LOGIN POST
// POST /login

router.post(
    "/login",
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: true
    }),
    (req, res) => {

        req.flash(
            "success",
            "Welcome back to Wanderlust!"
        );

        const redirectUrl = res.locals.redirectUrl || "/listings";

        delete req.session.redirectUrl;

        res.redirect(redirectUrl);

    }
);


// 5. LOGOUT
// GET /logout

router.get("/logout", (req, res, next) => {

    req.logout((err) => {

        if (err) {
            return next(err);
        }

        req.flash("success", "You are logged out!");

        res.redirect("/listings");

    });

});


module.exports = router;