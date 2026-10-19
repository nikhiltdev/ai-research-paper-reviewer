import userModel from "../model/user.model.js";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

export async function registerController(req , res)
{
    const {fullname , email , password} = req.body;

    const isExisting = await userModel.findOne({
        $or:[
            {email},
            {fullname}
        ]
    })

    if(isExisting) return res.status(403).json({message:"User Already Existing :("})
    const hashedPassword = bcrypt.hashSync(password , 10);
    const newUser = await userModel.create({
        fullname , 
        email ,
        password : hashedPassword
    })

    const token = jwt.sign({id : newUser._id},process.env.JWT_SECRET , {expiresIn:'7d'})

    res.cookie("token" , token)

    res.status(201).json({message:"User created" , 
        newUser
    })
}


export async function loginController(req, res) {
  try {
    const { email, password } = req.body;

    // 1. Validate fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // 2. Find existing user
    const isExisting = await userModel.findOne({ email });

    if (!isExisting) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 3. Compare password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      isExisting.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 4. Generate JWT token
    const token = jwt.sign(
      { id: isExisting._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5. Set cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // 6. Exclude password from response
    const user = isExisting.toObject();
    delete user.password;

    return res.status(200).json({
      message: "Login successful",
      user,
    });

  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}


export async function getmeController(req, res) {
  try {
    // Get user ID from authMiddleware
    const user = await userModel
      .findById(req.user.id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get Me Error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
