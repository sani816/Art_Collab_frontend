import { useState } from "react";
import { supabase } from "../supabaseClient";
import { useNavigate } from "react-router-dom";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLogin, setIsLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async () => {
    if (!email || !password || (!isLogin && !name)) {
      return alert("Enter all required fields!");
    }

    if (password.length < 6) {
      return alert("Password must be at least 6 characters");
    }

    // ================= LOGIN =================
    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return alert(error.message);

      navigate("/dashboard");
    }

    // ================= REGISTER =================
    else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
        },
      });

      if (error) return alert(error.message);

      alert("Registered successfully! Please login now.");

      setIsLogin(true);
      setEmail("");
      setPassword("");
      setName("");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden ">

      {/* 🎨 Artistic Background */}
      <div className="absolute inset-0">
        <img
          src="https://t4.ftcdn.net/jpg/00/81/13/95/360_F_81139557_AtIn6GPrjG8dwkNPRK87zBeqKIl2YS2Z.jpg"
          alt="Art Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/80 via-black/70 to-indigo-900/80"></div>
      </div>

      {/* 🖌 Glass Card */}
      <div className="relative z-10 backdrop-blur-xl bg-white/10 border border-white/20 p-8 rounded-2xl shadow-2xl w-96  hover:bg-transparent">

        <h2 className="text-3xl font-extrabold text-white text-center mb-6 tracking-wide">
          {isLogin ? "Welcome Back 🎨" : "Join ArtCollab ✨"}
        </h2>

        {!isLogin && (
          <input
            type="text"
            placeholder="Name"
            className="border border-white/20 bg-white/10 text-white placeholder-gray-300
p-3 w-full mb-4 rounded-lg
transition-all duration-300
hover:border-pink-400
hover:bg-white/20
focus:outline-none
focus:ring-2
focus:ring-pink-400"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <input
          type="email"
          placeholder="Email"
          className="border border-white/20 bg-white/10 text-white placeholder-gray-300
p-3 w-full mb-4 rounded-lg
transition-all duration-300
hover:border-pink-400
hover:bg-white/20
focus:outline-none
focus:ring-2
focus:ring-pink-400"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
           className="border border-white/20 bg-white/10 text-white placeholder-gray-300
p-3 w-full mb-4 rounded-lg
transition-all duration-300
hover:border-pink-400
hover:bg-white/20
focus:outline-none
focus:ring-2
focus:ring-pink-400"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-3 text-sm text-gray-300"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <button
          onClick={handleAuth}
          className="w-full py-3 rounded-lg font-semibold text-white
          bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500
          transition-all duration-300 hover:scale-105
          hover:shadow-[0_0_25px_rgba(236,72,153,0.8)]"
        >
          {isLogin ? "Login" : "Register"}
        </button>

        <p className="text-center text-sm text-gray-300 mt-4">
          {isLogin
            ? "Don't have an account?"
            : "Already have an account?"}{" "}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-pink-400 underline"
          >
            {isLogin ? "Register" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}