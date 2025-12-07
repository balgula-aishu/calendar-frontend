// src/pages/Login.jsx
import { useState } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";
import "./Login.css";

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setpassword] = useState("");
    const [message, setMessage] = useState("");

    const navigate = useNavigate();

    const handleLogin = async (e) => {
    e.preventDefault();

    try {
        const res = await API.post("/auth/login", { email, password });
        // console.log("Response:", res.data);

        const { token, user } = res.data;

        // Save token
        localStorage.setItem("token", token);

        // Save user object
        localStorage.setItem("user", JSON.stringify(user));

        // Also save role separately (optional but useful)
        localStorage.setItem("role", user.role);

        // console.log("Stored role:", user.role);

        setMessage("Login Successful!");
        navigate("/calendar");
    } catch (err) {
        console.log("Login Error:", err.response ? err.response.data : err);
        setMessage(err.response?.data?.message || "Login Failed");
    }
};

    return (
        <div className="login-container">
            <div className="login-card">
            <h2 className="login-title">Login</h2>
            <form onSubmit={handleLogin} className="login-form">
                <input
                    type="email"
                    placeholder="Enter Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="input-field"
                />

                <br /><br />

                <input
                    type="password"
                    placeholder="Enter Password"
                    value={password}
                    onChange={(e) => setpassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="input-field"
                />
                <br /><br />
                <button type="submit" className="login-btn">Login</button>
            </form>

            <p className="signup-text">
                New user? <a href="/register" className="signup-link">Create Account</a>
            </p>

            {message && <p className="message">{message}</p>}
        </div>
        </div>
    )
}
export default Login;
