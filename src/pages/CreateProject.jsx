import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function CreateProject() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [collabEmail, setCollabEmail] = useState("");
  const [user, setUser] = useState(null);
  const [collabCounts, setCollabCounts] = useState({});
  const [selectedProject, setSelectedProject] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [showCollabBox, setShowCollabBox] = useState(false);

  const categoryOptions = [
    "Painting","Digital Art","Sculpture","Music","Photography",
    "Writing","Animation","Graphic Design","Poetry","Filmmaking",
    "Illustration","Fashion Design","Calligraphy","Crafts","Mixed Media",
  ];

  useEffect(() => {
    getUser();
    fetchProjects();
  }, []);

  useEffect(() => {
    if (projects.length > 0) fetchCollaboratorCounts();
  }, [projects]);

  const getUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
  };

  // ---------------- CREATE PROJECT ----------------
  const createProject = async () => {
    if (!title || !category) return alert("Title and category required");
    if (!user) return alert("Login first");

    const { data, error } = await supabase
      .from("projects")
      .insert([{ title, description, category, created_by: user.id }])
      .select("*")
      .single();

    if (error) return alert(error.message);

    setProjects([data, ...projects]);
    setTitle(""); setDescription(""); setCategory("");
    alert("Project created!");
  };

  // ---------------- ADD COLLABORATOR ----------------
  const addCollaborator = async (projectId) => {
    if (!collabEmail) return alert("Enter email");

    const { error } = await supabase
      .from("project_collaborators")
      .insert([
        {
          project_id: projectId,
          email: collabEmail.toLowerCase(),
          role: "editor"
        }
      ]);

    if (error) return alert(error.message);

    alert("Collaborator Added!");
    setCollabEmail("");
    fetchCollaboratorCounts();
  };

  // ---------------- DELETE COLLABORATOR ----------------
  const deleteCollaborator = async (email) => {
    if (!selectedProject) return;
    if (!confirm(`Remove collaborator ${email}?`)) return;

    const { error } = await supabase
      .from("project_collaborators")
      .delete()
      .eq("project_id", selectedProject)
      .eq("email", email);

    if (error) return alert(error.message);

    alert("Collaborator removed!");
    // Refresh collaborators list
    openCollaborators(selectedProject);
    fetchCollaboratorCounts();
  };

  // ---------------- GET COLLABORATOR COUNT ----------------
  const fetchCollaboratorCounts = async () => {
    const { data, error } = await supabase
      .from("project_collaborators")
      .select("project_id");

    if (error) return;

    const counts = {};
    data.forEach(row => {
      counts[row.project_id] = (counts[row.project_id] || 0) + 1;
    });

    setCollabCounts(counts);
  };

  // ---------------- OPEN COLLABORATORS ----------------
  const openCollaborators = async (projectId) => {
    const { data, error } = await supabase
      .from("project_collaborators")
      .select("email")
      .eq("project_id", projectId);

    if (error) return alert(error.message);

    setCollaborators(data);
    setSelectedProject(projectId);
    setShowCollabBox(true);
  };

  // ---------------- DELETE PROJECT ----------------
  const deleteProject = async (projectId) => {
    if (!confirm("Delete this project?")) return;

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", projectId);

    if (error) return alert(error.message);

    setProjects(projects.filter(p => p.id !== projectId));
  };

  // ---------------- FETCH PROJECTS ----------------
  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return alert(error.message);
    setProjects(data);
  };

  const filteredProjects = projects.filter(
    p => (p.title?.toLowerCase().includes(search.toLowerCase()) ||
          p.category?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Create Project</h2>

      {/* CREATE FORM */}
      <div className="border p-4 rounded mb-6">
        <input
          type="text"
          placeholder="Project Title"
          className="border p-2 w-full mb-2 rounded"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />

        <select
          className="border p-2 w-full mb-2 rounded"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="">Select Category</option>
          {categoryOptions.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <textarea
          placeholder="Project Description"
          className="border p-2 w-full mb-2 rounded"
          value={description}
          onChange={e => setDescription(e.target.value)}
        />

        <button
          onClick={createProject}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Create Project
        </button>
      </div>

      {/* SEARCH */}
      <input
        type="text"
        placeholder="Search..."
        className="border p-2 w-full rounded mb-4"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {/* PROJECTS */}
      <div className="space-y-4">
        {filteredProjects.map(project => (
          <div key={project.id} className="border p-4 rounded shadow relative">

            {/* collaborator badge */}
            <div
              onClick={() => openCollaborators(project.id)}
              className="absolute top-3 right-3 bg-blue-600 text-white px-3 py-1 rounded-full text-sm cursor-pointer hover:bg-blue-700"
            >
              👥 {collabCounts[project.id] || 0}
            </div>

            <h3 className="text-lg font-bold">{project.title}</h3>
            <p className="text-sm italic">Category: {project.category}</p>
            <p className="mb-2">{project.description}</p>

            {/* ADD COLLABORATOR */}
            {user && project.created_by === user.id && (
              <div className="flex gap-2 mt-2">
                <input
                  type="email"
                  placeholder="Add any email..."
                  className="border p-2 flex-1 rounded"
                  value={collabEmail}
                  onChange={e => setCollabEmail(e.target.value)}
                />
                <button
                  onClick={() => addCollaborator(project.id)}
                  className="bg-green-600 text-white px-3 rounded"
                >
                  Add
                </button>
              </div>
            )}

            {/* DELETE PROJECT */}
            {user && project.created_by === user.id && (
              <button
                onClick={() => deleteProject(project.id)}
                className="bg-red-600 text-white px-3 py-1 rounded mt-2"
              >
                Delete
              </button>
            )}
          </div>
        ))}
      </div>

      {/* COLLABORATORS MODAL */}
      {showCollabBox && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white w-80 rounded-lg p-5 shadow-lg">
            <h2 className="text-xl font-bold mb-3 text-center">Collaborators</h2>

            {collaborators.length === 0 ? (
              <p className="text-center text-gray-500">No collaborators</p>
            ) : (
              <ul className="space-y-2 max-h-60 overflow-y-auto">
                {collaborators.map((c, index) => (
                  <li
                    key={index}
                    className="border p-2 rounded flex items-center justify-between"
                  >
                    <span>{c.email}</span>
                    {/* Delete collaborator button only for project owner */}
                    {user && projects.find(p => p.id === selectedProject)?.created_by === user.id && (
                      <button
                        onClick={() => deleteCollaborator(c.email)}
                        className="bg-red-500 text-white px-2 py-1 rounded text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <button
              onClick={() => setShowCollabBox(false)}
              className="mt-4 w-full bg-red-500 text-white py-2 rounded"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}