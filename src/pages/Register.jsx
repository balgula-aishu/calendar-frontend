import { useState } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";
import "./Register.css";

const Register=()=>{
    const [name,setName]=useState("");
    const [email,setEmail]=useState("");
    const [password,setpassword]=useState("");
    const [message,setMessage]=useState("");

    const navigate=useNavigate();
     const handleRegister=async(e)=>{
        e.preventDefault();

        try{
            const res=await API.post("/auth/register",{name, email, password,role:"user"});
            setMessage("Registration successful!");
            console.log(res.data);

            navigate("/");
        }catch(err){
            setMessage("Registration Failed");
        }
     }
     return(
        <div className="register-container">
            <div className="register-card">
            <h2 className="register-title">Register</h2>

            <form onSubmit={handleRegister} className="register-form">
                <input
                type="name"
                placeholder="Enter Name"
                value={name}
                onChange={(e)=>setName(e.target.value)}
                required
                className="input-field"
                ></input>
                <br/><br/>
                <input
                type="email"
                placeholder="Enter Email"
                value={email}
                onChange={(e)=>setEmail(e.target.value)}
                required
                className="input-field"
                ></input>
                <br/><br/>
                <input
                type="password"
                placeholder="Enter Password"
                value={password}
                onChange={(e)=>setpassword(e.target.value)}
                required
                className="input-field"
                ></input>
                <br/><br/>

                <button type="submit" className="register-btn">Register</button>
            </form>
            <p className="login-text">
                Already have an account?{" "}
                <a href="/" className="login-link">Login</a>
            </p>
            {message && <p className="message">{message}</p>}
        </div>
        </div>
     )
}
export default Register;