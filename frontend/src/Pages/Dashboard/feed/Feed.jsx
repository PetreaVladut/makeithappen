import React, { useState, useEffect } from "react";
import PostCard from "../components/postcard/PostCardMUI/PostCardMUI.jsx";
import "./Feed.css";
import Postare from "../components/postcard/PostCardMUI/PostCardMUI.jsx";
import { API_BASE } from "../../Auth/Utilities/contants.js";

const Feed = () => {
    const [posts, setPosts] = useState([]);
    const [isPostModalOpen, setIsPostModalOpen] = useState(false);

    // ⬇️ FETCH automat la încărcare
    useEffect(() => {
      console.log("🚀 useEffect a fost apelat");
      fetch(`${API_BASE}/posts/all`)
        .then((res) => res.json())
        .then((data) => {
          console.log("✅ Postări din backend:", data);
          setPosts(data);
        })
        .catch((err) => console.error("❌ Eroare la fetch:", err));
    }, []);

    // ⬇️ Funcția ta deja existentă
    const handlePostSubmit = (newPost) => {
        // Adaugă și în backend dacă vrei:
        fetch(`${API_BASE}/posts/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(newPost),
        })
        .then(res => res.json())
        .then(data => {
            console.log("Postare creată:", data);
            setPosts((prevPosts) => [...prevPosts, data]); // Adaugă cea nouă
        })
        .catch(err => console.error("Eroare la creare postare:", err));

        setIsPostModalOpen(false);
    };

    return (
        <div className="feed-container">
            <button className="post-idea-btn" onClick={() => setIsPostModalOpen(true)}>
                Post an Idea
            </button>

            <div className="posts-list">
                {posts.length > 0 ? (
                    posts.map((post) => <Postare key={post.id} post={post} />)
                ) : (
                    <p className="no-posts">No ideas posted yet.</p>
                )}
            </div>

            {isPostModalOpen && (
                <PostCard
                    onClose={() => setIsPostModalOpen(false)}
                    onSubmit={handlePostSubmit}
                />
            )}

        </div>
    );
};

export default Feed;
