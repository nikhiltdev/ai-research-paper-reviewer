import mongoose from "mongoose"

const authSchema = new mongoose.Schema({
    fullname : {
        type : String ,
        required : true
    },
    email : {
        type : String ,
        required : true
    },
    password : {
        type: String , 
        required : true
    }
},{timestamps: true})

const userModel = new mongoose.model("User" , authSchema)

export default userModel