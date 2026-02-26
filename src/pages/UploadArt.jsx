import { useState, useEffect } from "react";
import axios from "axios";
import { supabase } from "../supabaseClient";

export default function ArtPage() {
  // ===== Upload states =====
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");

  // ===== Feed states =====
  const [artworks, setArtworks] = useState([]);
  const [commentsInput, setCommentsInput] = useState({});
  const [likes, setLikes] = useState({});
  const [user, setUser] = useState(null);
  const [commentsList, setCommentsList] = useState({});

  const categories = [
    "Painting",
    "Digital Art",
    "Photography",
    "Sculpture",
    "Sketch",
    "Other",
  ];

  // ===== Get logged-in user =====
  useEffect(() => {
    getUser();
    fetchArtworks();
  }, []);

  const getUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
  };

  // ===== Fetch artworks =====
  const fetchArtworks = async () => {
    const { data: arts, error } = await supabase
      .from("artworks")
      .select(`
        *,
        likes(user_id),
        comments(
          id,
          message,
          user_id,
          created_at,
          profiles(full_name),
          comment_reactions(reaction,user_id)
        )
      `)
      .order("created_at", { ascending: false });

    if (error) return alert("Failed to fetch artworks: " + error.message);

    setArtworks(arts);

    // likes count
    const likesCount = {};
    arts.forEach((art) => {
      likesCount[art.id] = art.likes ? art.likes.length : 0;
    });
    setLikes(likesCount);

    // comments list
    const allComments = {};
    arts.forEach((art) => {
      allComments[art.id] = art.comments || [];
    });
    setCommentsList(allComments);
  };

  // ===== Upload artwork =====
  const handleUpload = async () => {
    if (!file || !title || !category)
      return alert("Select a file, enter a title, and choose a category");

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64Data = reader.result.split(",")[1];
      const { data: userData } = await supabase.auth.getUser();
      const user_id = userData.user.id;

      try {
        await axios.post("http://localhost:5000/api/upload", {
          title,
          fileName: `${Date.now()}-${file.name}`,
          fileContent: base64Data,
          user_id,
          category,
        });

        alert("Uploaded successfully!");
        setTitle("");
        setFile(null);
        setCategory("");
        fetchArtworks(); // refresh feed immediately
      } catch (err) {
        alert(err.response?.data?.error?.message || "Upload failed");
      }
    };
  };

  // ===== Comments =====
  const addComment = async (artId) => {
    if (!commentsInput[artId]) return alert("Write something!");
    if (!user) return alert("Login first!");

    const { data,error } = await supabase
      .from("comments")
      .insert([
        {
          artwork_id: artId,
          user_id: user.id,
          message: commentsInput[artId],
        },
      ])
      .select(`
        id,
        message,
        user_id,
        profiles(full_name),
        comment_reactions(reaction,user_id)
      `)
      .single();

    if (error) return alert(error.message);

    setCommentsList((prev) => ({
      ...prev,
      [artId]: [...(prev[artId] || []), data],
    }));

    setCommentsInput((prev) => ({ ...prev, [artId]: "" }));
  };

  // ===== Likes =====
  const toggleLike = async (artId) => {
    if (!user) return alert("Login first!");

    const { data: existingLike } = await supabase
      .from("likes")
      .select("*")
      .eq("artwork_id", artId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingLike) {
      await supabase.from("likes").delete().eq("id", existingLike.id);
      setLikes((prev) => ({ ...prev, [artId]: prev[artId] - 1 }));
    } else {
      await supabase.from("likes").insert([{ artwork_id: artId, user_id: user.id }]);
      setLikes((prev) => ({ ...prev, [artId]: prev[artId] + 1 }));
    }
  };

  // ===== Comment reactions =====
  const reactToComment = async (commentId, type) => {
    if (!user) return alert("Login first!");

    const { data: existing } = await supabase
      .from("comment_reactions")
      .select("*")
      .eq("comment_id", commentId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      if (existing.reaction === type) {
        await supabase.from("comment_reactions").delete().eq("id", existing.id);
      } else {
        await supabase
          .from("comment_reactions")
          .update({ reaction: type })
          .eq("id", existing.id);
      }
    } else {
      await supabase.from("comment_reactions").insert([
        {
          comment_id: commentId,
          user_id: user.id,
          reaction: type,
        },
      ]);
    }

    fetchArtworks();
  };

  // ===== Delete comment =====
  const deleteComment = async (commentId, ownerId) => {
    if (!user) return alert("Login first!");
    if (user.id !== ownerId) return alert("You can delete only your comment");

    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (error) return alert(error.message);

    fetchArtworks();
  };

  // ===== Delete artwork =====
  const deleteArt = async (artId, ownerId) => {
    if (!user) return alert("Login first!");
    if (user.id !== ownerId) return alert("You can only delete your own artwork!");

    const { error } = await supabase.from("artworks").delete().eq("id", artId);
    if (error) return alert(error.message);

    setArtworks((prev) => prev.filter((a) => a.id !== artId));
  };

  // ===== Download =====
  const downloadImage = async (url, title) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();

      let ext = "png";
      if (blob.type.includes("jpeg")) ext = "jpg";

      const fileURL = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = fileURL;
      link.download = `${title || "artwork"}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(fileURL);
    } catch (err) {
      alert("Download failed!");
      console.error(err);
    }
  };

  return (
    <div className="p-6 space-y-8">
      {/* ===== Upload Section ===== */}
      <div className="border p-6 rounded-md shadow-md">
        <h2 className="text-xl font-bold mb-3">Upload Art</h2>

        <input
          type="text"
          placeholder="Art Title"
          className="border p-2 w-full mb-3"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <select
          className="border p-2 w-full mb-3"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Select Category</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <input
          type="file"
          className="border p-2 w-full mb-3"
          onChange={(e) => setFile(e.target.files[0])}
        />

        <button
          onClick={handleUpload}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Upload
        </button>
      </div>

      {/* ===== Feed Section ===== */}
      {artworks.map((art) => (
        <div key={art.id} className="border p-4 mb-6 rounded-md shadow-md">
          <h3 className="font-bold text-lg">{art.title}</h3>

          <img
            src={art.file_url}
            alt={art.title}
            className="w-full h-64 object-cover my-2 rounded-md"
          />

          {/* Action Buttons */}
          <div className="flex items-center mb-2 space-x-2">
            <button
              onClick={() => toggleLike(art.id)}
              className="bg-red-500 text-white px-3 py-1 rounded"
            >
              ❤️ {likes[art.id] || 0} Like
            </button>

            <button
              onClick={() =>
                navigator.clipboard.writeText(art.file_url) && alert("Link copied!")
              }
              className="bg-blue-500 text-white px-3 py-1 rounded"
            >
              Share
            </button>

            {user && art.user_id === user.id && (
              <button
                onClick={() => deleteArt(art.id, art.user_id)}
                className="bg-black text-white px-3 py-1 rounded"
              >
                Delete
              </button>
            )}

            <button
              onClick={() => downloadImage(art.file_url, art.title)}
              className="bg-gray-700 text-white px-3 py-1 rounded"
            >
              Download
            </button>
          </div>

          {/* Comment Input */}
          <div className="flex mt-2 space-x-2">
            <input
              placeholder="Write a comment..."
              className="border p-1 flex-1 rounded"
              value={commentsInput[art.id] || ""}
              onChange={(e) =>
                setCommentsInput((prev) => ({ ...prev, [art.id]: e.target.value }))
              }
            />
            <button
              onClick={() => addComment(art.id)}
              className="bg-green-500 text-white px-3 py-1 rounded"
            >
              Comment
            </button>
          </div>

          {/* Comments */}
          <div className="mt-3 space-y-2">
            {(commentsList[art.id] || []).map((c) => {
              const likesCount =
                c.comment_reactions?.filter((r) => r.reaction === "like").length || 0;
              const dislikesCount =
                c.comment_reactions?.filter((r) => r.reaction === "dislike").length || 0;

              return (
                <div key={c.id} className="border rounded p-2 text-sm">
                  <div>
                    <span className="font-semibold">{c.profiles?.full_name || c.profiles?.email || "User"}:</span>{" "}
                    {c.message}
                  </div>

                  <div className="flex items-center gap-3 mt-1">
                    <button
                      onClick={() => reactToComment(c.id, "like")}
                      className="text-green-600"
                    >
                      👍 {likesCount}
                    </button>

                    <button
                      onClick={() => reactToComment(c.id, "dislike")}
                      className="text-red-600"
                    >
                      👎 {dislikesCount}
                    </button>

                    {user && user.id === c.user_id && (
                      <button
                        onClick={() => deleteComment(c.id, c.user_id)}
                        className="text-gray-700"
                      >
                        🗑 Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}