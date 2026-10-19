import mongoose from "mongoose"

const documentSchema = new mongoose.Schema({
    user : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        required : true
    },
    title : {
        type : String ,
        reuired : true
    },
    fileUrl : {
        type : String ,
        required : true
    }
} , {timestamps:true})

const documentModel = new mongoose.Model("Document" , documentSchema)

export default documentModel