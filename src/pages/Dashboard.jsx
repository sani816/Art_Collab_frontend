import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import useAuth from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import ProfilePanel from "../pages/ProfileSidebar";

const BACKEND_URL = "https://your-backend.vercel.app";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  export const getProfiles = async () => {
  try {
    const res = await fetch(`${BACKEND_URL}/`);
    if (!res.ok) throw new Error("Failed to fetch profiles");
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
};

  const [avatarUrl, setAvatarUrl] = useState("");
  const [openProfile, setOpenProfile] = useState(false);

  const [projectsCount, setProjectsCount] = useState(0);
  const [artworksCount, setArtworksCount] = useState(0);
  const [portfolioCount, setPortfolioCount] = useState(0);
  const [recentWorks, setRecentWorks] = useState([]);
  const [profileCompletion, setProfileCompletion] = useState(0);

  const [challenges, setChallenges] = useState([]);
  const [joinedChallenges, setJoinedChallenges] = useState([]);

  const [latestArtwork, setLatestArtwork] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");

  const [likedByUser, setLikedByUser] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  // ---------------- INIT ----------------
  useEffect(() => {
    if (user === undefined) return;
    if (!user) navigate("/auth");
    else loadAllData();
  }, [user]);

  const loadAllData = async () => {
    await Promise.all([
      loadAvatar(),
      loadAnalytics(),
      loadChallenges(),
      loadLatestArtwork()
    ]);
  };

  // ---------------- LOAD AVATAR ----------------
  const loadAvatar = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("profile_url")
      .eq("id", user.id)
      .single();
    if (data?.profile_url) setAvatarUrl(data.profile_url);
  };

  // ---------------- LOAD ANALYTICS ----------------
  const loadAnalytics = async () => {
    const { data: projects } = await supabase
      .from("projects")
      .select("id")
      .eq("created_by", user.id);
    setProjectsCount(projects?.length || 0);

    const { data: artworks } = await supabase
      .from("artworks")
      .select("id")
      .eq("user_id", user.id);
    setArtworksCount(artworks?.length || 0);

    const { data: portfolio } = await supabase
      .from("portfolio")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setPortfolioCount(portfolio?.length || 0);
    setRecentWorks(portfolio?.slice(0, 3) || []);

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (profile) {
      let filled = 0;
      if (profile.full_name) filled++;
      if (profile.bio) filled++;
      if (profile.skills) filled++;
      if (profile.profile_url) filled++;
      setProfileCompletion(Math.round((filled / 4) * 100));
    }
  };

  // ---------------- LOGOUT ----------------
  const logout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  // ---------------- LOAD CHALLENGES ----------------
  const loadChallenges = async () => {
    const { data: challengeData } = await supabase
      .from("challenges")
      .select("*")
      .order("created_at", { ascending: false });
    setChallenges(challengeData || []);

    const { data: joined } = await supabase
      .from("challenge_participants")
      .select("challenge_id")
      .eq("user_id", user.id);
    setJoinedChallenges(joined?.map(j => j.challenge_id) || []);
  };

  const joinChallenge = async (challengeId) => {
    if (joinedChallenges.includes(challengeId)) return alert("Already joined");
    const { error } = await supabase.from("challenge_participants").insert({
      challenge_id: challengeId,
      user_id: user.id
    });
    if (error) return alert(error.message);
    setJoinedChallenges(prev => [...prev, challengeId]);
    alert("Joined successfully!");
  };

  const getChallengeStatus = (challenge) => {
    if (!challenge?.end_date) return "ongoing";
    const now = new Date().getTime();
    const end = new Date(challenge.end_date).getTime();
    if (now < end) return "ongoing";
    if (!challenge.winner_user) return "pending";
    if (challenge.winner_user === user.id) return "winner";
    return "lost";
  };

  // ---------------- LOAD LATEST ARTWORK ----------------
  const loadLatestArtwork = async () => {
    const { data: artwork } = await supabase
      .from("artworks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (!artwork) return;
    setLatestArtwork(artwork);

    // COMMENTS
    const { data: cmts } = await supabase
      .from("artwork_comments")
      .select("id, user_id, comment, profiles(full_name)")
      .eq("artwork_id", artwork.id)
      .order("created_at", { ascending: true });
    setComments(cmts || []);

    // LIKES
    const { data: likes } = await supabase
      .from("likes")
      .select("user_id")
      .eq("artwork_id", artwork.id);
    setLikesCount(likes?.length || 0);
    setLikedByUser(likes?.some(l => l.user_id === user.id));

    // REAL-TIME
    const channel = supabase
      .channel(`artwork-${artwork.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "artwork_comments", filter: `artwork_id=eq.${artwork.id}` },
        (payload) => setComments(prev => [...prev, payload.new])
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "likes", filter: `artwork_id=eq.${artwork.id}` },
        (payload) => setLikesCount(prev => prev + 1)
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  };

  // ---------------- LIKE ----------------
  const toggleLike = async () => {
    if (!latestArtwork) return;

    const { data: existing } = await supabase
      .from("likes")
      .select("*")
      .eq("artwork_id", latestArtwork.id)
      .eq("user_id", user.id)
      .single();

    if (existing) {
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("id", existing.id);
      if (!error) {
        setLikedByUser(false);
        setLikesCount(prev => Math.max(prev - 1, 0));
      }
    } else {
      const { error } = await supabase
        .from("likes")
        .insert({ artwork_id: latestArtwork.id, user_id: user.id });
      if (!error) {
        setLikedByUser(true);
        setLikesCount(prev => prev + 1);
      }
    }
  };

  // ---------------- ADD COMMENT ----------------
  const addComment = async () => {
    if (!newComment.trim() || !latestArtwork) return;

    const { data, error } = await supabase
      .from("artwork_comments")
      .insert({
        artwork_id: latestArtwork.id,
        user_id: user.id,
        comment: newComment
      })
      .select()
      .single();

    if (!error) {
      setComments(prev => [...prev, data]);
      setNewComment("");
    }
  };

  if (!user) return null;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Artist Dashboard</h1>
        <div className="flex items-center gap-4">
          <img
            src={avatarUrl || "https://via.placeholder.com/150"}
            alt="profile"
            className="w-12 h-12 rounded-full object-cover border-2 border-gray-300 cursor-pointer hover:scale-105 transition"
            onClick={() => setOpenProfile(true)}
          />
          <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded">Logout</button>
        </div>
      </div>

      {/* ANALYTICS */}
      <div className="grid grid-cols-4 gap-6 mb-10">
        <StatCard title="Projects" value={projectsCount} color="bg-blue-100" />
        <StatCard title="Artworks" value={artworksCount} color="bg-green-100" />
        <StatCard title="Portfolio Items" value={portfolioCount} color="bg-purple-100" />
        <StatCard title="Profile Completion" value={`${profileCompletion}%`} color="bg-yellow-100" />
      </div>

      {/* LATEST ARTWORK */}
      {latestArtwork && (
        <div className="bg-gray-100 p-6 rounded-xl shadow mb-8">
          <h2 className="text-xl font-bold mb-4">🖼 Your Latest Artwork</h2>
          <img
            src={latestArtwork.file_url}
            alt="Latest Artwork"
            className="rounded-xl w-full max-h-80 object-cover mb-4"
          />

          {/* LIKE BUTTON */}
          <div className="flex gap-4 mb-4">
            <button
              onClick={toggleLike}
              className={`px-4 py-2 rounded ${likedByUser ? "bg-gray-400" : "bg-red-500 text-white"}`}
            >
              ❤️ Like ({likesCount})
            </button>
          </div>

          {/* COMMENTS */}
          <div>
            <h4 className="font-semibold mb-2">Comments</h4>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="border p-2 rounded flex-1"
              />
              <button onClick={addComment} className="bg-black text-white px-4 py-2 rounded">
                Comment
              </button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="text-sm bg-white p-2 rounded shadow">
                  <span className="font-semibold">{c.profiles?.full_name || (c.user_id === user.id ? "You" : c.user_id)}:</span>{" "}
                  {c.comment}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CHALLENGES */}
      <div className="bg-white shadow rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">🎨 Art Challenges</h2>
        {challenges.length === 0 ? (
          <p>No active challenges.</p>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            {challenges.map((ch) => {
              const joined = joinedChallenges.includes(ch.id);
              const status = getChallengeStatus(ch);
              return (
                <div key={ch.id} className="border rounded-xl overflow-hidden shadow hover:shadow-lg transition">
                  <img
                    src={ch.banner_url || "https://via.placeholder.com/400x200"}
                    alt={ch.title}
                    className="h-40 w-full object-cover"
                  />
                  <div className="p-4 space-y-2">
                    <h3 className="text-lg font-bold">{ch.title}</h3>
                    <p className="text-sm text-gray-600">{ch.description}</p>
                    <div className="text-sm">
                      🏆 Reward: <span className="font-semibold">{ch.reward}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Ends: {ch.end_date ? new Date(ch.end_date).toLocaleDateString() : "N/A"}
                    </div>
                    {status === "ongoing" &&
                      (joined ? (
                        <div className="w-full bg-blue-500 text-white py-2 rounded text-center">Joined ✓</div>
                      ) : (
                        <button
                          onClick={() => joinChallenge(ch.id)}
                          className="w-full bg-black text-white py-2 rounded hover:bg-gray-800"
                        >
                          Participate
                        </button>
                      ))}
                    {status === "pending" && (
                      <div className="w-full bg-yellow-500 text-white py-2 rounded text-center font-semibold">
                        ⏳ Result Pending
                      </div>
                    )}
                    {status === "winner" && (
                      <div className="w-full bg-green-600 text-white py-2 rounded text-center font-bold">
                        🏆 You Won!
                      </div>
                    )}
                    {status === "lost" && (
                      <div className="w-full bg-red-500 text-white py-2 rounded text-center font-semibold">
                        ❌ Not Selected
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProfilePanel open={openProfile} onClose={() => setOpenProfile(false)} refreshAvatar={loadAvatar} />
    </div>
  );
}

// Reusable Stat Card
function StatCard({ title, value, color }) {
  return (
    <div className={`${color} p-6 rounded-xl shadow text-center`}>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
  );
}