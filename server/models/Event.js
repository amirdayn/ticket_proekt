const mongoose = require("mongoose");
module.exports = mongoose.model("Event", new mongoose.Schema({ title:{type:String,required:true,trim:true}, city:{type:String,required:true,trim:true}, location:{type:String,required:true,trim:true}, date:{type:Date,required:true}, price:{type:Number,required:true}, availableTickets:{type:Number,required:true} }, {timestamps:true}));
