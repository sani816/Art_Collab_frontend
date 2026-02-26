import { useState } from "react";

const userProfile = {
  interests: ["digital painting", "nature", "fantasy", "neon", "abstract"],
  pastArt: ["forest landscape", "dragon illustration", "neon cityscape", "space scene"],
};

const themes = ["sunset", "stormy sky", "mystical forest", "underwater world", "cyberpunk city"];
const colors = ["vibrant", "pastel", "neon", "monochrome", "warm", "cool"];
const subjects = ["dragons", "robots", "flowers", "mountains", "fantasy creatures", "magical objects"];

export default function AISuggestions() {
  const [aiSuggestion, setAiSuggestion] = useState("");

  const generateSuggestion = () => {
    const interest = userProfile.interests[Math.floor(Math.random() * userProfile.interests.length)];
    const theme = themes[Math.floor(Math.random() * themes.length)];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const subject = subjects[Math.floor(Math.random() * subjects.length)];

    const suggestion = `Create a ${color} ${theme} with ${subject} (${interest})`;
    setAiSuggestion(suggestion);
  };

  const resetSuggestion = () => {
    setAiSuggestion("");
  };

  return (
    <div className="p-6 max-w-xl mx-auto text-center">
      <h2 className="text-2xl font-bold mb-4">AI Art Suggestion</h2>

      <div className="mb-4">
        <button
          className="bg-green-500 text-white px-4 py-2 rounded mr-2"
          onClick={generateSuggestion}
        >
          Get AI Suggestion
        </button>
        <button
          className="bg-red-500 text-white px-4 py-2 rounded"
          onClick={resetSuggestion}
        >
          Reset
        </button>
      </div>

      {aiSuggestion && (
        <div className="bg-gray-100 p-4 rounded shadow text-left">
          <strong>Suggested Prompt:</strong> {aiSuggestion}
        </div>
      )}
    </div>
  );
}