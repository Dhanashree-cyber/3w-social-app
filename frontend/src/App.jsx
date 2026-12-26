
import { useEffect, useState } from "react";
import api from "./services/api";
import "./App.css";

function App() {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [posts, setPosts] = useState([]);
  const [postText, setPostText] = useState("");
  const [postImage, setPostImage] = useState(null);
  const [posting, setPosting] = useState(false);
  const [commentInputs, setCommentInputs] = useState({});
  const [search, setSearch] = useState("");
  const [feedError, setFeedError] = useState("");

  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light"
  );

  const [activePage, setActivePage] = useState("home");
  const [profile, setProfile] = useState(null);
  const [myPosts, setMyPosts] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [publicProfile, setPublicProfile] = useState(null);
  const [publicPosts, setPublicPosts] = useState([]);
  const [publicProfileLoading, setPublicProfileLoading] = useState(false);
  const [publicProfileError, setPublicProfileError] = useState("");

  const [editUsername, setEditUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  const fetchPosts = async () => {
    try {
      const response = await api.get("/posts");
      setPosts(response.data.posts || []);
      setFeedError("");
    } catch {
      setFeedError("Unable to load posts. Please try again.");
    }
  };

  useEffect(() => {
    if (user) fetchPosts();
  }, [user]);

  const fetchProfile = async () => {
    setProfileLoading(true);
    setProfileError("");
    setProfileMessage("");

    try {
      const response = await api.get("/profile/me");
      const fetchedUser = response.data.user;

      setProfile(fetchedUser);
      setMyPosts(response.data.posts || []);

      setEditUsername(fetchedUser.username || "");
      setDisplayName(fetchedUser.displayName || "");
      setBio(fetchedUser.bio || "");
      setProfileImage(null);

      setUser((previous) => {
        const updatedUser = { ...previous, ...fetchedUser };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        return updatedUser;
      });
    } catch (error) {
      setProfileError(
        error.response?.data?.message ||
          "Unable to load your profile. Please check your connection."
      );
    } finally {
      setProfileLoading(false);
    }
  };

useEffect(() => {
  if (user && activePage === "profile") {
    fetchProfile();
  }
}, [activePage]);

  const fetchPublicProfile = async (userId) => {
    setPublicProfileLoading(true);
    setPublicProfileError("");
    setPublicProfile(null);
    setPublicPosts([]);

    try {
      const response = await api.get(`/profile/${userId}`);
      setPublicProfile(response.data.user);
      setPublicPosts(response.data.posts || []);
    } catch (error) {
      setPublicProfileError(
        error.response?.data?.message || "Unable to load this user's profile."
      );
    } finally {
      setPublicProfileLoading(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage("");

    if (isSignup) {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(username.trim())) {
        setMessage("Username must be 3–20 characters.");
        return;
      }

      if (!/^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/.test(password)) {
        setMessage("Password needs 8 characters, a letter and a number.");
        return;
      }
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setMessage("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const payload = isSignup
        ? { username: username.trim(), email: cleanEmail, password }
        : { email: cleanEmail, password };

      const response = await api.post(endpoint, payload);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      setUser(response.data.user);
      setActivePage("home");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setPosts([]);
    setProfile(null);
    setMyPosts([]);
    setPublicProfile(null);
    setPublicPosts([]);
    setActivePage("home");
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!postText.trim() && !postImage) {
      setFeedError("Write something or select an image.");
      return;
    }

    if (postImage && postImage.size > 5 * 1024 * 1024) {
      setFeedError("Image size must be 5 MB or less.");
      return;
    }

    const formData = new FormData();
    formData.append("text", postText);

    if (postImage) formData.append("image", postImage);

    setPosting(true);
    setFeedError("");

    try {
      await api.post("/posts", formData);
      setPostText("");
      setPostImage(null);

      const fileInput = document.getElementById("post-image");
      if (fileInput) fileInput.value = "";

      await fetchPosts();
    } catch (error) {
      setFeedError(
        error.response?.data?.message || "Could not publish your post."
      );
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      await api.post(`/posts/${postId}/like`);
      await fetchPosts();

      if (activePage === "profile") {
        await fetchProfile();
      }
    } catch {
      setFeedError("Unable to update like.");
    }
  };

  const handleComment = async (e, postId) => {
    e.preventDefault();

    const text = commentInputs[postId]?.trim();
    if (!text) return;

    try {
      await api.post(`/posts/${postId}/comments`, { text });

      setCommentInputs((previous) => ({
        ...previous,
        [postId]: "",
      }));

      await fetchPosts();

      if (activePage === "profile") {
        await fetchProfile();
      }
    } catch {
      setFeedError("Unable to add comment.");
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileMessage("");
    setProfileError("");

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(editUsername.trim())) {
      setProfileError(
        "Username must be 3–30 characters and use only letters, numbers or underscores."
      );
      return;
    }

    if (displayName.trim().length > 50) {
      setProfileError("Display name cannot exceed 50 characters.");
      return;
    }

    if (bio.trim().length > 160) {
      setProfileError("Bio cannot exceed 160 characters.");
      return;
    }

    if (profileImage && profileImage.size > 5 * 1024 * 1024) {
      setProfileError("Profile image must be 5 MB or less.");
      return;
    }

    const formData = new FormData();
    formData.append("username", editUsername.trim());
    formData.append("displayName", displayName.trim());
    formData.append("bio", bio.trim());

    if (profileImage) {
      formData.append("profileImage", profileImage);
    }

    setSavingProfile(true);

    try {
      const response = await api.put("/profile/me", formData);
      const updatedUser = response.data.user;

      setProfile(updatedUser);
      setUser((previous) => {
        const mergedUser = { ...previous, ...updatedUser };
        localStorage.setItem("user", JSON.stringify(mergedUser));
        return mergedUser;
      });

      setEditingProfile(false);
      setProfileImage(null);
      setProfileMessage("Your profile has been updated successfully.");

      await fetchPosts();
      await fetchProfile();
    } catch (error) {
      setProfileError(
        error.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const filteredPosts = posts.filter((post) => {
    const query = search.toLowerCase();

    return (
      post.username?.toLowerCase().includes(query) ||
      post.text?.toLowerCase().includes(query)
    );
  });

  const totalLikes = posts.reduce(
    (total, post) => total + (post.likes?.length || 0),
    0
  );

  const totalComments = posts.reduce(
    (total, post) => total + (post.comments?.length || 0),
    0
  );

  const toggleTheme = () => {
    setTheme((previous) =>
      previous === "light" ? "dark" : "light"
    );
  };

  const openPage = (page) => {
    setActivePage(page);
    setSearch("");
    setFeedError("");
    setProfileError("");
    setProfileMessage("");
    setEditingProfile(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPublicProfile = (userId) => {
    const currentUserId = user?.id || user?._id;

    if (!userId) return;

    if (String(userId) === String(currentUserId)) {
      openPage("profile");
      return;
    }

    setActivePage("publicProfile");
    setSearch("");
    setFeedError("");
    setProfileError("");
    setProfileMessage("");
    setEditingProfile(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    fetchPublicProfile(userId);
  };

  const getInitial = (name) => name?.charAt(0)?.toUpperCase() || "U";

  const renderPost = (post) => {
    const currentUserId = user.id || user._id;
    const isLiked = post.likes?.some(
      (like) => String(like.userId) === String(currentUserId)
    );

    return (
      <article className="panel post-card" key={post._id}>
        <div className="post-author">
          <button
            type="button"
            className="avatar post-avatar"
            onClick={() => openPublicProfile(post.authorId)}
            aria-label={`View ${post.username}'s profile`}
            title={`View ${post.username}'s profile`}
            style={{ border: 0, padding: 0, cursor: "pointer" }}
          >
            {getInitial(post.username)}
          </button>

          <div className="author-details">
            <button
              type="button"
              onClick={() => openPublicProfile(post.authorId)}
              title={`View ${post.username}'s profile`}
              style={{
                border: 0,
                padding: 0,
                background: "transparent",
                color: "inherit",
                font: "inherit",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {post.username}
            </button>
            <small>{new Date(post.createdAt).toLocaleString()}</small>
          </div>

          <span className="post-menu">•••</span>
        </div>

        {post.text && <p className="post-content">{post.text}</p>}

        {post.imageUrl && (
          <img
            className="post-media"
            src={post.imageUrl}
            alt="Shared post"
            loading="lazy"
          />
        )}

        <div className="post-metrics">
          <span>♥ {post.likes?.length || 0} likes</span>
          <span>{post.comments?.length || 0} comments</span>
        </div>

        <div className="post-actions">
          <button
            className={isLiked ? "post-action liked" : "post-action"}
            onClick={() => handleLike(post._id)}
          >
            {isLiked ? "♥ Liked" : "♡ Like"}
          </button>
          <span className="post-action-label">▢ Comment</span>
        </div>

        {post.comments?.length > 0 && (
          <div className="comments-list">
            {post.comments.map((comment, index) => (
              <div className="comment-item" key={index}>
                <strong>{comment.username}</strong>
                <p>{comment.text}</p>
              </div>
            ))}
          </div>
        )}

        <form
          className="comment-form"
          onSubmit={(e) => handleComment(e, post._id)}
        >
          <input
            placeholder="Write a comment..."
            value={commentInputs[post._id] || ""}
            onChange={(e) =>
              setCommentInputs((previous) => ({
                ...previous,
                [post._id]: e.target.value,
              }))
            }
            maxLength={1000}
            required
          />
          <button type="submit">Send</button>
        </form>
      </article>
    );
  };

  if (!user) {
    return (
      <div className={`auth-screen ${theme}`}>
        <div className="auth-card">
          <div className="auth-logo">3W</div>
          <h1>Welcome to 3W Social</h1>
          <p className="auth-subtitle">
            A place to connect, share and grow.
          </p>

          <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>

          <form onSubmit={handleAuth}>
            {isSignup && (
              <div className="field">
                <label>Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your username"
                  minLength={3}
                  maxLength={20}
                  required
                />
              </div>
            )}

            <div className="field">
              <label>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                minLength={isSignup ? 8 : undefined}
                maxLength={64}
                required
              />
            </div>

            {message && <p className="auth-error">{message}</p>}

            <button className="primary-button full-button" disabled={loading}>
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? "Already a member?" : "New to 3W Social?"}
            <button
              className="text-button"
              onClick={() => {
                setIsSignup(!isSignup);
                setMessage("");
              }}
            >
              {isSignup ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  const pageTitle =
    activePage === "profile"
      ? "My Profile"
      : activePage === "publicProfile"
        ? "Community Member"
        : activePage === "feed"
          ? "Community Feed"
          : "Community Feed";

  return (
    <div className={`app-shell ${theme}`} data-theme={theme}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">3W</div>
          <div>
            <strong>3W Social</strong>
            <small>COMMUNITY PLATFORM</small>
          </div>
        </div>

        <div className="sidebar-label">MENU</div>

        <nav className="sidebar-nav">
          <button
            className={`nav-link ${activePage === "home" ? "active" : ""}`}
            onClick={() => openPage("home")}
          >
            <span>⌂</span> Home
          </button>

          <button
            className={`nav-link ${activePage === "feed" || activePage === "publicProfile" ? "active" : ""}`}
            onClick={() => openPage("feed")}
          >
            <span>◎</span> Community Feed
          </button>

          <button
            className={`nav-link ${activePage === "profile" ? "active" : ""}`}
            onClick={() => openPage("profile")}
          >
            <span>◉</span> My Profile
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">SIGNED IN AS</div>

          <button
            className="sidebar-profile sidebar-profile-button"
            onClick={() => openPage("profile")}
          >
            {user.profileImage ? (
              <img className="avatar" src={user.profileImage} alt="Profile" />
            ) : (
              <div className="avatar">{getInitial(user.username)}</div>
            )}

            <div className="profile-info">
              <strong>{user.username}</strong>
              <small>Member</small>
            </div>
          </button>

          <button className="logout-link" onClick={handleLogout}>
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="topbar-eyebrow">YOUR SPACE</p>
            <h1>{pageTitle}</h1>
          </div>

          <div className="topbar-actions">
            {activePage !== "profile" && activePage !== "publicProfile" && (
              <label className="search-box">
                <span>⌕</span>
                <input
                  type="search"
                  placeholder="Search posts or people..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            )}

            <button
              className="theme-toggle"
              onClick={toggleTheme}
              title="Switch theme"
              aria-label="Switch theme"
            >
              {theme === "light" ? "☾" : "☀"}
              <span>{theme === "light" ? "Dark" : "Light"}</span>
            </button>

            <button
              className="top-avatar profile-icon-button"
              onClick={() => openPage("profile")}
              title="Open my profile"
              aria-label="Open my profile"
            >
              {user.profileImage ? (
                <img src={user.profileImage} alt="My profile" />
              ) : (
                getInitial(user.username)
              )}
            </button>
          </div>
        </header>

        {activePage === "publicProfile" ? (
          <div className="profile-page">
            <button
              type="button"
              className="primary-button"
              onClick={() => openPage("feed")}
              style={{ marginBottom: 18 }}
            >
              ← Back to community feed
            </button>

            {publicProfileLoading ? (
              <div className="panel profile-state">Loading member profile...</div>
            ) : publicProfileError ? (
              <div className="profile-alert error">{publicProfileError}</div>
            ) : publicProfile ? (
              <>
                <section className="panel profile-page-card">
                  <div className="profile-page-cover"></div>
                  <div className="profile-page-content">
                    <div className="profile-page-heading">
                      <div className="profile-page-avatar">
                        {publicProfile.profileImage ? (
                          <img
                            src={publicProfile.profileImage}
                            alt={`${publicProfile.username}'s profile`}
                          />
                        ) : (
                          getInitial(publicProfile.username)
                        )}
                      </div>
                    </div>

                    <div className="profile-details">
                      <h2>
                        {publicProfile.displayName || publicProfile.username}
                      </h2>
                      <p className="profile-username">
                        @{publicProfile.username}
                      </p>
                      <p className="profile-bio">
                        {publicProfile.bio || "No bio added yet."}
                      </p>

                      <div className="profile-stats">
                        <div>
                          <strong>{publicPosts.length}</strong>
                          <span>Posts</span>
                        </div>
                        <div>
                          <strong>
                            {publicPosts.reduce(
                              (total, post) => total + (post.likes?.length || 0),
                              0
                            )}
                          </strong>
                          <span>Likes received</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="feed-heading profile-post-heading">
                  <div>
                    <h2>{publicProfile.displayName || publicProfile.username}'s Posts</h2>
                    <p>Posts shared with the community.</p>
                  </div>
                  <span className="post-count">{publicPosts.length} POSTS</span>
                </div>

                {publicPosts.length === 0 ? (
                  <div className="panel empty-state">
                    <div className="empty-icon">✳</div>
                    <h3>No posts yet</h3>
                    <p>This member has not shared anything yet.</p>
                  </div>
                ) : (
                  publicPosts.map(renderPost)
                )}
              </>
            ) : null}
          </div>
        ) : activePage === "profile" ? (
          <div className="profile-page">
            {profileLoading ? (
              <div className="panel profile-state">
                Loading your profile...
              </div>
            ) : (
              <>
                {profileError && (
                  <div className="profile-alert error">{profileError}</div>
                )}

                {profileMessage && (
                  <div className="profile-alert success">
                    {profileMessage}
                  </div>
                )}

                {profile && (
                  <>
                    <section className="panel profile-page-card">
                      <div className="profile-page-cover"></div>

                      <div className="profile-page-content">
                        <div className="profile-page-heading">
                          <div className="profile-page-avatar">
                            {profile.profileImage ? (
                              <img
                                src={profile.profileImage}
                                alt="Profile"
                              />
                            ) : (
                              getInitial(profile.username)
                            )}
                          </div>

                          <button
                            className="primary-button"
                            onClick={() => {
                              setEditingProfile(!editingProfile);
                              setProfileError("");
                              setProfileMessage("");
                            }}
                          >
                            {editingProfile ? "Cancel editing" : "Edit profile"}
                          </button>
                        </div>

                        {!editingProfile ? (
                          <div className="profile-details">
                            <h2>
                              {profile.displayName || profile.username}
                            </h2>
                            <p className="profile-username">
                              @{profile.username}
                            </p>
                            <p className="profile-bio">
                              {profile.bio || "No bio added yet."}
                            </p>
                            <p className="profile-email">
                              {profile.email}
                            </p>

                            <div className="profile-stats">
                              <div>
                                <strong>{myPosts.length}</strong>
                                <span>Posts</span>
                              </div>
                              <div>
                                <strong>
                                  {myPosts.reduce(
                                    (total, post) =>
                                      total + (post.likes?.length || 0),
                                    0
                                  )}
                                </strong>
                                <span>Likes received</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <form
                            className="profile-edit-form"
                            onSubmit={handleProfileUpdate}
                          >
                            <h2>Edit your profile</h2>

                            <div className="field">
                              <label>Profile photo</label>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  setProfileImage(e.target.files?.[0] || null)
                                }
                              />
                              <small>Maximum image size: 5 MB</small>
                            </div>

                            <div className="field">
                              <label>Display name</label>
                              <input
                                value={displayName}
                                onChange={(e) =>
                                  setDisplayName(e.target.value)
                                }
                                placeholder="Your display name"
                                maxLength={50}
                              />
                            </div>

                            <div className="field">
                              <label>Username</label>
                              <input
                                value={editUsername}
                                onChange={(e) =>
                                  setEditUsername(e.target.value)
                                }
                                placeholder="Your username"
                                minLength={3}
                                maxLength={30}
                                required
                              />
                            </div>

                            <div className="field">
                              <label>Bio</label>
                              <textarea
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Tell the community about yourself..."
                                maxLength={160}
                                rows={4}
                              />
                              <small>{bio.length}/160 characters</small>
                            </div>

                            <div className="field">
                              <label>Email address</label>
                              <input value={profile.email || ""} disabled />
                              <small>Email address cannot be changed here.</small>
                            </div>

                            {profileError && (
                              <p className="auth-error">{profileError}</p>
                            )}

                            <button
                              className="primary-button"
                              disabled={savingProfile}
                            >
                              {savingProfile ? "Saving..." : "Save changes"}
                            </button>
                          </form>
                        )}
                      </div>
                    </section>

                    <div className="feed-heading profile-post-heading">
                      <div>
                        <h2>My Posts</h2>
                        <p>Your contributions to the community.</p>
                      </div>
                      <span className="post-count">
                        {myPosts.length} POSTS
                      </span>
                    </div>

                    {myPosts.length === 0 ? (
                      <div className="panel empty-state">
                        <div className="empty-icon">✳</div>
                        <h3>No posts yet</h3>
                        <p>
                          Your posts will appear here when you share something.
                        </p>
                        <button
                          className="primary-button profile-create-button"
                          onClick={() => openPage("home")}
                        >
                          Create your first post
                        </button>
                      </div>
                    ) : (
                      myPosts.map(renderPost)
                    )}
                  </>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="content-grid">
            <section className="feed-column">
              {activePage === "home" && (
                <>
                  <div className="welcome-banner">
                    <div>
                      <span className="banner-tag">YOUR COMMUNITY</span>
                      <h2>
                        Good to see you,{" "}
                        {profile?.displayName || user.displayName || user.username}.
                      </h2>
                      <p>
                        Share an update and start a conversation today.
                      </p>
                    </div>
                    <div className="banner-symbol">✳</div>
                  </div>

                  <section className="panel composer-panel">
                    <div className="section-heading">
                      <div>
                        <h2>Create something</h2>
                        <p>Share your thoughts with the community.</p>
                      </div>
                      <span className="heading-icon">✎</span>
                    </div>

                    <form onSubmit={handleCreatePost}>
                      <textarea
                        className="post-textarea"
                        placeholder="What's happening in your world?"
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        maxLength={2000}
                        rows={4}
                      />

                      {postImage && (
                        <div className="file-preview">
                          <span>▧ {postImage.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setPostImage(null);
                              const input =
                                document.getElementById("post-image");
                              if (input) input.value = "";
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      <div className="composer-footer">
                        <label
                          htmlFor="post-image"
                          className="upload-button"
                        >
                          ＋ Add photo
                        </label>

                        <input
                          id="post-image"
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setPostImage(e.target.files?.[0] || null)
                          }
                          hidden
                        />

                        <button
                          className="primary-button publish-button"
                          disabled={posting}
                        >
                          {posting ? "Publishing..." : "Publish post →"}
                        </button>
                      </div>

                      <small className="composer-hint">
                        Text or image required · Maximum image size 5 MB
                      </small>
                    </form>
                  </section>
                </>
              )}

              {feedError && <div className="feed-error">{feedError}</div>}

              <div className="feed-heading">
                <div>
                  <h2>
                    {activePage === "home" ? "Latest updates" : "Community posts"}
                  </h2>
                  <p>See what everyone is sharing.</p>
                </div>
                <span className="post-count">
                  {filteredPosts.length} POSTS
                </span>
              </div>

              {filteredPosts.length === 0 && (
                <div className="panel empty-state">
                  <div className="empty-icon">✳</div>
                  <h3>
                    {search ? "No matching posts" : "Your feed is waiting"}
                  </h3>
                  <p>
                    {search
                      ? "Try another search term."
                      : "Be the first to share something with your community."}
                  </p>
                </div>
              )}

              {filteredPosts.map(renderPost)}
            </section>

            <aside className="right-column">
              <section className="panel stats-panel">
                <div className="section-heading">
                  <div>
                    <h3>Community overview</h3>
                    <p>Your feed at a glance.</p>
                  </div>
                </div>

                <div className="stat-row">
                  <div className="stat-icon blue">▤</div>
                  <div>
                    <strong>{posts.length}</strong>
                    <small>Total posts</small>
                  </div>
                </div>

                <div className="stat-row">
                  <div className="stat-icon purple">♥</div>
                  <div>
                    <strong>{totalLikes}</strong>
                    <small>Community likes</small>
                  </div>
                </div>

                <div className="stat-row">
                  <div className="stat-icon green">▢</div>
                  <div>
                    <strong>{totalComments}</strong>
                    <small>Conversations</small>
                  </div>
                </div>
              </section>

              <button
                className="panel profile-panel profile-panel-button"
                onClick={() => openPage("profile")}
              >
                <div className="profile-cover"></div>
                <div className="profile-avatar-large">
                  {user.profileImage ? (
                    <img src={user.profileImage} alt="Profile" />
                  ) : (
                    getInitial(user.username)
                  )}
                </div>
                <h3>{user.displayName || user.username}</h3>
                <p>@{user.username}</p>
                <span className="member-badge">
                  ✦ View your profile
                </span>
              </button>

              <section className="community-note">
                <span>✳</span>
                <h3>Good conversations start here.</h3>
                <p>
                  Share respectfully, support others and make this community
                  better.
                </p>
              </section>
            </aside>
          </div>
        )}

        <footer className="app-footer">
          <span>© 2026 3W Social</span>
          <span>Connect. Share. Interact.</span>
        </footer>
      </main>

      <nav className="mobile-nav">
        <button
          className={activePage === "home" ? "active" : ""}
          onClick={() => openPage("home")}
        >
          <span>⌂</span>
          Home
        </button>

        <button
          className={activePage === "feed" || activePage === "publicProfile" ? "active" : ""}
          onClick={() => openPage("feed")}
        >
          <span>◎</span>
          Feed
        </button>

        <button
          className={activePage === "profile" ? "active" : ""}
          onClick={() => openPage("profile")}
        >
          <span>◉</span>
          Profile
        </button>
      </nav>
    </div>
  );
}

export default App;
