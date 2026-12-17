import mongoose from "mongoose"

const authSchema = new mongoose.Schema({
    fullname : {
        type : String ,
        required : true,
        trim: true,
        minlength: 2,
        maxlength: 100,
    },
    email : {
        type : String ,
        required : true,
        lowercase: true,
        trim: true,
        maxlength: 254,
        unique: true,
    },
    password : {
        type: String , 
        required : true,
        minlength: 8,
        maxlength: 128,
        select: false,
    }
},{timestamps: true})

const userModel = mongoose.model("User" , authSchema)

export default userModel