const mongoose = require("mongoose");

const Schema = mongoose.Schema;

// Image Schema
const imageSchema = new Schema({
    url: String,
    filename: String
});

// Listing Schema
const listingSchema = new Schema({

    title: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    image: {
        type: imageSchema,
        default: () => ({
            url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6",
            filename: "default-image"
        })
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    location: {
        type: String,
        required: true
    },

    country: {
        type: String,
        required: true
    },

    owner: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },

    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review"
        }
    ],

    geometry: {
        type: {
            type: String,
            enum: ["Point"]
        },
        coordinates: {
            type: [Number]
        }
    }

});

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;