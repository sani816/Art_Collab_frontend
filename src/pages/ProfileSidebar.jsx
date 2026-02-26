import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import useAuth from "../context/AuthContext";

export default function ProfilePanel({ open, onClose, refreshAvatar }) {
  const { user } = useAuth();

  const [profile, setProfile] = useState({});
  const [portfolio, setPortfolio] = useState([]);
  const [editing, setEditing] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const [portfolioFile, setPortfolioFile] = useState(null);
  const [portfolioTitle, setPortfolioTitle] = useState("");
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // ---------------- Fetch Profile & Portfolio ----------------
  useEffect(() => {
    if (user && open) {
      fetchProfile();
      fetchPortfolio();
    }
  }, [user, open]);

  const fetchProfile = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (!error && data) setProfile(data);
  };

  const fetchPortfolio = async () => {
    const { data, error } = await supabase
      .from("portfolio")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (!error) setPortfolio(data || []);
  };

  // ---------------- Avatar Upload ----------------
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return alert("Choose a profile photo first");
    setUploadingAvatar(true);

    try {
      const fileExt = avatarFile.name.split(".").pop();
      const filePath = `avatars/${user.id}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, avatarFile, { upsert: true });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ profile_url: data.publicUrl })
        .eq("id", user.id);
      if (updateError) throw updateError;

      setProfile((prev) => ({ ...prev, profile_url: data.publicUrl }));
      setAvatarFile(null);
      setAvatarPreview(null);
      refreshAvatar();
      alert("Profile photo updated!");
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ---------------- Profile Update ----------------
  const updateProfile = async () => {
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        skills: profile.skills,
      })
      .eq("id", user.id);

    if (error) return alert(error.message);
    setEditing(false);
    alert("Profile updated!");
  };

  // ---------------- Portfolio Upload (PDF only) ----------------
  const handlePortfolioChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Only PDF files are allowed for portfolio.");
      e.target.value = null;
      return;
    }

    setPortfolioFile(file);
  };

  const uploadPortfolio = async () => {
    if (!portfolioFile) return alert("Choose a PDF file");
    if (!portfolioTitle) return alert("Enter a title");

    setUploadingPortfolio(true);

    try {
      const filePath = `portfolio/${user.id}/${Date.now()}_${portfolioFile.name}`;

      const { error: uploadError } = await supabase.storage
        .from("portfolio-files")
        .upload(filePath, portfolioFile);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("portfolio-files")
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase.from("portfolio").insert({
        user_id: user.id,
        title: portfolioTitle,
        file_url: data.publicUrl,
        file_type: "pdf",
      });
      if (insertError) throw insertError;

      setPortfolioFile(null);
      setPortfolioTitle("");
      fetchPortfolio();
      alert("Portfolio PDF uploaded!");
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingPortfolio(false);
    }
  };

  // ---------------- Portfolio Delete ----------------
  const deletePortfolioItem = async (item) => {
    if (!confirm("Are you sure you want to delete this portfolio item?")) return;

    try {
      const filePath = item.file_url.split("/storage/v1/object/public/")[1];
      await supabase.storage.from("portfolio-files").remove([filePath]);

      await supabase.from("portfolio").delete().eq("id", item.id);

      fetchPortfolio();
      alert("Portfolio item deleted!");
    } catch (err) {
      alert(err.message);
    }
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div
        className={`fixed top-0 right-0 w-96 h-full bg-white shadow-2xl z-50 p-6 overflow-y-auto transition-transform duration-300
        ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <h2 className="text-2xl font-bold mb-4">My Profile</h2>

        {/* Avatar */}
        <div className="flex flex-col items-center mb-6">
          <img
            src={avatarPreview || profile.profile_url || "https://via.placeholder.com/150"}
            alt="avatar"
            className="w-28 h-28 rounded-full object-cover border"
          />
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="mt-3"
          />
          <button
            onClick={uploadAvatar}
            className="bg-blue-500 text-white px-3 py-1 rounded mt-2"
            disabled={uploadingAvatar}
          >
            {uploadingAvatar ? "Uploading..." : "Upload Photo"}
          </button>
        </div>

        {/* Profile Info */}
        {editing ? (
          <>
            <input
              className="border p-2 w-full mb-2"
              value={profile.full_name || ""}
              placeholder="Full Name"
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            />
            <textarea
              className="border p-2 w-full mb-2"
              value={profile.bio || ""}
              placeholder="Bio"
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            />
            <input
              className="border p-2 w-full mb-2"
              value={profile.skills || ""}
              placeholder="Skills"
              onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
            />
            <button
              onClick={updateProfile}
              className="bg-green-500 text-white px-3 py-1 rounded"
            >
              Save Profile
            </button>
          </>
        ) : (
          <>
            <p className="font-bold text-lg">{profile.full_name}</p>
            <p className="text-sm text-gray-600">{profile.bio}</p>
            <p className="text-sm mt-1">Skills: {profile.skills}</p>
            <button
              onClick={() => setEditing(true)}
              className="bg-gray-800 text-white px-3 py-1 rounded mt-3"
            >
              Edit Profile
            </button>
          </>
        )}

        {/* Portfolio Upload */}
        <div className="mt-6">
          <h3 className="font-bold mb-2">Portfolio (PDF only)</h3>
          <input
            type="text"
            placeholder="PDF Title"
            value={portfolioTitle}
            onChange={(e) => setPortfolioTitle(e.target.value)}
            className="border p-2 w-full mb-2"
          />
          <input
            type="file"
            accept="application/pdf"
            onChange={handlePortfolioChange}
            className="mb-2"
          />
          <button
            onClick={uploadPortfolio}
            className="bg-purple-600 text-white px-3 py-1 rounded mb-4"
            disabled={uploadingPortfolio}
          >
            {uploadingPortfolio ? "Uploading..." : "Upload PDF"}
          </button>

          {/* Portfolio List */}
          <div className="space-y-3">
            {portfolio.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <a
                  href={item.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline text-sm flex-1"
                >
                  {item.title}
                </a>
                <button
                  onClick={() => deletePortfolioItem(item)}
                  className="text-red-500 text-xs hover:underline"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-4 bg-gray-300 px-4 py-2 rounded w-full"
        >
          Close
        </button>
      </div>
    </>
  );
}