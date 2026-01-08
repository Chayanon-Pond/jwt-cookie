import express from 'express';
import { Database } from './util/database.mjs';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import cookieParser from 'cookie-parser';



const app = express();
app.use(cookieParser());
const secret = 'your_secret_key';
app.use(express.json());
app.use(cors({
    credentials: true,
    origin: ["http://127.0.0.1:5500", "http://localhost:5500"]
}));
const PORT = 8000;
const db = new Database();

app.get("/test",(req,res) =>{
    res.status(200).send("Test successful");
})
app.post("/register", async(req,res) =>{
    const newUser = {
        ...req.body,
        create_at: new Date(),
        update_at: new Date(),
        published_at: new Date()
    }
    try{
        const tokenHash = await bcrypt.hash(newUser.password, 10);
        newUser.password = tokenHash;
        const result = await db.pool.query(`INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *`, 
        [newUser.email, newUser.password]);
        res.status(201).json({message: "User registered successfully", user: result.rows[0]});

    }catch(err){
        console.error(err);
        res.status(500).send("Server error");
    }
})

app.post("/login", async(req,res) =>{
    const {email, password} = req.body;
    try{
        const result = await db.pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
        const userData = result.rows[0];
        if(!userData){
            return  res.status(401).json({message: "Invalid credentials"});
        }
        const match = await bcrypt.compare(password, userData.password);

        if(!match){
            return res.status(401).json({message: "Invalid credentials"});
        }
        const token = jwt.sign({email, role: "admin"}, secret, {expiresIn: '1h'});
        res.cookie('token', token, {
            maxAge: 3600000,
            httpOnly: true,
            secure: true,
            sameSite: 'None'
        });
        res.status(200).json({message: "Login successful"});

    }catch(err){
        console.error(err);
        res.status(500).send("Server error");
    }
})
app.get("/users", async(req,res) =>{
    try{
        const authCookie = req.cookies.token;
        console.log("Auth Token:", authCookie);
        const decoded = jwt.verify(authCookie, secret);
        console.log("Decoded Token:", decoded);
        const checkResult = await db.pool.query("SELECT * FROM users WHERE email = $1", [decoded.email]);
        if(!checkResult.rows[0]){
            res.status(401).json({
                message: "Unauthorized access"
            });
            return;
        }
        const result = await db.pool.query("SELECT * FROM users");
        res.json({users: result.rows});
        
    }catch(err){
        console.error(err);
        res.status(500).json({
            message: "authentication failed",
            err
        })
    }
})



app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
})