let posts = [];
    let editId = null;
    let deleteId = null;
    let searchQuery = "";
    let isListening = false;
    let recognition = null;
    let speechSynthesis = window.speechSynthesis;
    let isTTSEnabled = true;
    let currentUtterance = null;
    let voices = [];
    let chatHistory = [];
    let deleteMode = false;
    let pendingDeletePost = null;
    
    // Authentication variables
    let currentUser = null;
    let users = [];

    // Initialize authentication
    function initializeAuth() {
      const savedUsers = localStorage.getItem("blogUsers");
      if (savedUsers) {
        users = JSON.parse(savedUsers);
      }
      
      const savedCurrentUser = localStorage.getItem("currentUser");
      if (savedCurrentUser) {
        currentUser = JSON.parse(savedCurrentUser);
        updateUIForLoggedInUser();
      } else {
        showAuth();
      }
    }

    // Update UI for logged in user
    function updateUIForLoggedInUser() {
      document.getElementById("authButtons").style.display = "none";
      document.getElementById("userInfo").style.display = "flex";
      document.getElementById("usernameDisplay").textContent = currentUser.username;
      document.getElementById("newPostBtn").style.display = "flex";
      document.getElementById("aiBtn").style.display = "flex";
      document.getElementById("homeBtn").style.display = "flex";
      document.querySelector('.chatbot-toggle').style.display="flex";
      
      // Initialize chatbot with personalized greeting
      initializeChatbot();
      
      // Load user-specific posts
      loadPosts();
      showHome();
    }

    // Initialize chatbot with personalized greeting
    function initializeChatbot() {
      const messagesContainer = document.getElementById('chatbotMessages');
      messagesContainer.innerHTML = '';
      
      const greetingMessage = `Hello${currentUser ? ' ' + currentUser.username : ''}! I'm your AI blog assistant. I can help you create or delete blog posts using voice commands or text.`;
      
      addMessage(greetingMessage, false);
      
      // Add command hints
      const hintsElement = document.createElement('div');
      hintsElement.className = 'command-hints';
      hintsElement.innerHTML = `
        <span class="command-tag">Say "delete" to remove posts</span>
        <span class="command-tag">Say "stop" to stop speaking</span>
        <span class="command-tag">Say "clear" to clear chat</span>
        <span class="command-tag">Include "title" and "description"</span>
      `;
      
      const lastMessage = messagesContainer.lastChild;
      lastMessage.appendChild(hintsElement);
      
      // Add speak button
      const speakButton = document.createElement('button');
      speakButton.className = 'speak-btn';
      speakButton.innerHTML = '<i class="fas fa-volume-up"></i>';
      speakButton.title = "Speak this message";
      speakButton.onclick = function() {
        speakMessage(greetingMessage);
      };
      lastMessage.appendChild(speakButton);
    }

    // Show authentication form
    function showAuth() {
      document.getElementById("content").innerHTML = `
        <div class="auth-container">
          <div class="auth-tabs">
            <div class="auth-tab active" onclick="switchAuthTab('login')">Login</div>
            <div class="auth-tab" onclick="switchAuthTab('register')">Register</div>
          </div>
          
          <form id="loginForm" class="auth-form active" onsubmit="handleLogin(event)">
            <h2><i class="fas fa-sign-in-alt"></i> Login</h2>
            <div class="form-group">
              <label for="loginUsername">Username</label>
              <input type="text" id="loginUsername" required>
            </div>
            <div class="form-group">
              <label for="loginPassword">Password</label>
              <input type="password" id="loginPassword" required>
            </div>
            <button type="submit" class="submit-btn">
              <i class="fas fa-sign-in-alt"></i> Login
            </button>
            <div class="auth-footer">
              Don't have an account? <a href="#" onclick="switchAuthTab('register')">Register here</a>
            </div>
          </form>
          
          <form id="registerForm" class="auth-form" onsubmit="handleRegister(event)">
            <h2><i class="fas fa-user-plus"></i> Register</h2>
            <div class="form-group">
              <label for="registerUsername">Username</label>
              <input type="text" id="registerUsername" required>
            </div>
            <div class="form-group">
              <label for="registerEmail">Email</label>
              <input type="email" id="registerEmail" required>
            </div>
            <div class="form-group">
              <label for="registerPassword">Password</label>
              <input type="password" id="registerPassword" required minlength="6">
            </div>
            <div class="form-group">
              <label for="confirmPassword">Confirm Password</label>
              <input type="password" id="confirmPassword" required>
            </div>
            <button type="submit" class="submit-btn">
              <i class="fas fa-user-plus"></i> Register
            </button>
            <div class="auth-footer">
              Already have an account? <a href="#" onclick="switchAuthTab('login')">Login here</a>
            </div>
          </form>
        </div>
      `;
    }

    // Switch between login and register tabs
    function switchAuthTab(tab) {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
      
      document.querySelector(`.auth-tab:nth-child(${tab === 'login' ? 1 : 2})`).classList.add('active');
      document.getElementById(`${tab}Form`).classList.add('active');
    }

    // Handle user registration
    function handleRegister(event) {
      event.preventDefault();
      
      const username = document.getElementById("registerUsername").value;
      const email = document.getElementById("registerEmail").value;
      const password = document.getElementById("registerPassword").value;
      const confirmPassword = document.getElementById("confirmPassword").value;
      
      // Check if passwords match
      if (password !== confirmPassword) {
        notify("Passwords do not match", "error");
        return;
      }
      
      // Check if username already exists
      if (users.find(user => user.username === username)) {
        notify("Username already exists", "error");
        return;
      }
      
      // Check if email already exists
      if (users.find(user => user.email === email)) {
        notify("Email already registered", "error");
        return;
      }
      
      // Create new user
      const newUser = {
        id: Date.now(),
        username,
        email,
        password, // In a real app, this should be hashed
        createdAt: new Date().toISOString()
      };
      
      users.push(newUser);
      localStorage.setItem("blogUsers", JSON.stringify(users));
      
      notify("Registration successful! Please login.", "success");
      switchAuthTab('login');
      
      // Clear form
      document.getElementById("registerForm").reset();
    }

    // Handle user login
    function handleLogin(event) {
      event.preventDefault();
      
      const username = document.getElementById("loginUsername").value;
      const password = document.getElementById("loginPassword").value;
      
      // Find user
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        currentUser = user;
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
        updateUIForLoggedInUser();
        notify(`Welcome back, ${username}!`, "success");
      } else {
        notify("Invalid username or password", "error");
      }
    }

    // Handle user logout
    function logout() {
      currentUser = null;
      localStorage.removeItem("currentUser");
      
      document.getElementById("authButtons").style.display = "flex";
      document.getElementById("userInfo").style.display = "none";
      document.getElementById("newPostBtn").style.display = "none";
      document.getElementById("aiBtn").style.display = "none";
      document.getElementById("homeBtn").style.display = "none";
      
      showAuth();
      notify("You have been logged out", "success");
    }

    // Initialize Text-to-Speech
    function initializeTTS() {
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = loadVoices;
      }
      loadVoices();
    }

    function loadVoices() {
      voices = speechSynthesis.getVoices();
    }

    // Text-to-Speech function
    function speakMessage(message) {
      if (!isTTSEnabled || !speechSynthesis) return;
      
      if (currentUtterance) {
        speechSynthesis.cancel();
      }
      
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;
      
      const preferredVoices = [
        'Google UK English Female',
        'Microsoft Hazel Desktop',
        'Google US English',
        'Microsoft Zira Desktop',
        'Samantha'
      ];
      
      let selectedVoice = voices.find(voice => 
        preferredVoices.some(pref => voice.name.includes(pref))
      ) || voices.find(voice => voice.lang.includes('en'));
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      
      // Add visual feedback for speaking
      const voiceBtn = document.getElementById('voiceBtn');
      voiceBtn.classList.add('speaking');
      voiceBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
      voiceBtn.title = "AI is speaking...";
      
      utterance.onend = function() {
        voiceBtn.classList.remove('speaking');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.title = "Start voice recording";
        currentUtterance = null;
      };
      
      utterance.onerror = function() {
        voiceBtn.classList.remove('speaking');
        currentUtterance = null;
      };
      
      currentUtterance = utterance;
      speechSynthesis.speak(utterance);
    }

    // Stop speaking function
    function stopSpeaking() {
      if (speechSynthesis && currentUtterance) {
        speechSynthesis.cancel();
        const voiceBtn = document.getElementById('voiceBtn');
        voiceBtn.classList.remove('speaking');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.title = "Start voice recording";
        currentUtterance = null;
      }
    }

    // Clear chat history
    function clearChat() {
      const messagesContainer = document.getElementById('chatbotMessages');
      messagesContainer.innerHTML = '';
      chatHistory = [];
      deleteMode = false;
      pendingDeletePost = null;
      
      const chatbotContainer = document.getElementById('chatbotContainer');
      chatbotContainer.classList.remove('delete-mode');
      
      addMessage("Chat cleared! How can I help you with your blog posts today?", false);
      speakMessage("Chat cleared! How can I help you with your blog posts today")
    }

    // Toggle Text-to-Speech
    function toggleTTS() {
      isTTSEnabled = !isTTSEnabled;
      const ttsToggle = document.getElementById('ttsToggle');
      
      if (isTTSEnabled) {
        ttsToggle.innerHTML = '<i class="fas fa-volume-up"></i>';
        ttsToggle.classList.add('active');
        ttsToggle.classList.remove('muted');
        notify("Voice responses enabled", "success");
      } else {
        ttsToggle.innerHTML = '<i class="fas fa-volume-mute"></i>';
        ttsToggle.classList.remove('active');
        ttsToggle.classList.add('muted');
        stopSpeaking();
        notify("Voice responses disabled", "success");
      }
    }

    // Enhanced speech recognition
    function initializeSpeechRecognition() {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        document.getElementById('voiceBtn').style.display = 'none';
        addMessage("Voice commands not supported in your browser", false);
        return null;
      }

      try {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;

        recognition.onstart = function() {
          isListening = true;
          const voiceBtn = document.getElementById('voiceBtn');
          voiceBtn.classList.add('listening');
          voiceBtn.innerHTML = '<i class="fas fa-circle"></i>';
          voiceBtn.title = "Listening... Click to stop";
          showChatStatus("🎤 Listening...");
        };

        recognition.onresult = function(event) {
          const transcript = event.results[0][0].transcript;
          document.getElementById('chatInput').value = transcript;
          processUserMessage(transcript);
        };

        recognition.onerror = function(event) {
          console.error('Speech recognition error:', event.error);
          stopListening();
        };

        recognition.onend = function() {
          stopListening();
        };

        return recognition;
      } catch (error) {
        console.error('Failed to initialize speech recognition:', error);
        return null;
      }
    }

    function startListening() {
      if (!recognition) {
        recognition = initializeSpeechRecognition();
        if (!recognition) {
          notify("Speech recognition not available", "error");
          return;
        }
      }
      
      if (isListening) {
        stopListening();
        return;
      }
      
      try {
        recognition.start();
      } catch (error) {
        notify("Error starting voice recognition", "error");
      }
    }

    function stopListening() {
      if (recognition && isListening) {
        recognition.stop();
        isListening = false;
        const voiceBtn = document.getElementById('voiceBtn');
        voiceBtn.classList.remove('listening');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.title = "Start voice recording";
        hideChatStatus();
      }
    }

    function showChatStatus(message) {
      hideChatStatus();
      const status = document.createElement('div');
      status.className = 'chat-status';
      status.textContent = message;
      document.getElementById('chatbotContainer').appendChild(status);
    }

    function hideChatStatus() {
      const existingStatus = document.querySelector('.chat-status');
      if (existingStatus) {
        existingStatus.remove();
      }
    }

    /* ---- Local Storage helpers ---- */
    function savePosts() {
      if (!currentUser) return;
      
      const userPostsKey = `posts_${currentUser.id}`;
      localStorage.setItem(userPostsKey, JSON.stringify(posts));
    }

    function loadPosts() {
      if (!currentUser) return;
      
      const userPostsKey = `posts_${currentUser.id}`;
      const saved = localStorage.getItem(userPostsKey);
      if (saved) {
        posts = JSON.parse(saved);
      } else {
        posts = [
          { 
            id: Date.now(), 
            title: "Welcome to Blog Manager Pro", 
            description: "This is a sample post to get you started. Create your own posts using the form or try our AI voice assistant!", 
            image: "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1200&q=80", 
            date: new Date().toISOString().split("T")[0],
            userId: currentUser.id
          },
          { 
            id: Date.now() + 1, 
            title: "Technology Trends", 
            description: "Exploring the latest trends in technology and artificial intelligence.", 
            image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1200&q=80", 
            date: new Date().toISOString().split("T")[0],
            userId: currentUser.id
          }
        ];
        savePosts();
      }
    }

    // Function to find posts by title or description
    function findPostsByKeyword(keyword) {
      const lowerKeyword = keyword.toLowerCase();
      return posts.filter(post => 
        post.title.toLowerCase().includes(lowerKeyword) || 
        post.description.toLowerCase().includes(lowerKeyword)
      );
    }

    // Function to delete post by ID
    function deletePostById(postId) {
      posts = posts.filter(post => post.id !== postId);
      savePosts();
      showHome();
      return true;
    }

    // Function to show post suggestions for deletion
    function showPostSuggestions(keyword = '') {
      let matchingPosts = posts;
      
      if (keyword) {
        matchingPosts = findPostsByKeyword(keyword);
      }
      
      if (matchingPosts.length === 0) {
        const noPostsMessage = keyword ? 
          `No posts found matching "${keyword}". Here are all your posts:` : 
          "You don't have any posts yet.";
        addMessage(noPostsMessage, false);
        matchingPosts = posts;
      }
      
      if (matchingPosts.length > 0) {
        const suggestionMessage = keyword ? 
          `Found ${matchingPosts.length} post(s) matching "${keyword}":` : 
          "Here are all your posts. Click on one to delete it:";
        addMessage(suggestionMessage, false);
        
        matchingPosts.forEach(post => {
          const suggestionElement = document.createElement('div');
          suggestionElement.className = 'post-suggestion';
          suggestionElement.innerHTML = `
            <div class="suggestion-title">${post.title}</div>
            <div class="suggestion-description">${post.description}</div>
          `;
          suggestionElement.onclick = () => confirmPostDeletion(post);
          document.getElementById('chatbotMessages').appendChild(suggestionElement);
        });
        
        const instructionElement = document.createElement('div');
        instructionElement.className = 'delete-instruction';
        instructionElement.textContent = "Click on a post above to delete it, or say another title to search again.";
        document.getElementById('chatbotMessages').appendChild(instructionElement);
      } else {
        addMessage("You don't have any posts to delete. Create some posts first!", false);
        speakMessage("You don't have any posts to delete. Try creating some posts first.");
        exitDeleteMode();
      }
    }

    // Function to confirm post deletion
    function confirmPostDeletion(post) {
      pendingDeletePost = post;
      const confirmationMessage = `Are you sure you want to delete "${post.title}"?`;
      addMessage(confirmationMessage, false);
      
      const buttonsContainer = document.createElement('div');
      buttonsContainer.className = 'confirmation-buttons';
      buttonsContainer.innerHTML = `
        <button class="confirmation-btn confirm-yes" onclick="executePostDeletion()">Yes, Delete</button>
        <button class="confirmation-btn confirm-no" onclick="cancelPostDeletion()">No, Cancel</button>
      `;
      document.getElementById('chatbotMessages').appendChild(buttonsContainer);
      speakMessage(`Are you sure you want to delete ${post.title}? Say yes to confirm or no to cancel.`);
    }

    // Function to execute post deletion
    function executePostDeletion() {
      if (pendingDeletePost) {
        const postTitle = pendingDeletePost.title;
        deletePostById(pendingDeletePost.id);
        addMessage(`✅ Post "${postTitle}" has been deleted successfully.`, false);
        speakMessage(`Great! I've deleted the post titled ${postTitle}. You can view it on the home page.`);
        notify(`Post "${postTitle}" deleted`, "success");
        pendingDeletePost = null;
        exitDeleteMode();
      }
    }

    // Function to cancel post deletion
    function cancelPostDeletion() {
      if (pendingDeletePost) {
        addMessage(`Deletion cancelled. "${pendingDeletePost.title}" was not deleted.`, false);
        speakMessage("Okay, I won't delete that post.");
        pendingDeletePost = null;
        showPostSuggestions();
      }
    }

    // Function to enter delete mode
    function enterDeleteMode() {
      deleteMode = true;
      const chatbotContainer = document.getElementById('chatbotContainer');
      chatbotContainer.classList.add('delete-mode');
      addMessage("🔍 I'll help you delete a post. What post would you like to delete? You can say the title or description.", false);
      speakMessage("I'll help you delete a post. What post would you like to remove? Say the title or describe it.");
      showPostSuggestions();
    }

    // Function to exit delete mode
    function exitDeleteMode() {
      deleteMode = false;
      pendingDeletePost = null;
      const chatbotContainer = document.getElementById('chatbotContainer');
      chatbotContainer.classList.remove('delete-mode');
    }

    /* ---- Enhanced AI Chatbot Functions ---- */
    function toggleChatbot() {
      const chatbotContainer = document.getElementById('chatbotContainer');
      const chatbotToggle = document.querySelector('.chatbot-toggle');
      
      if (chatbotContainer.style.display === 'flex') {
        chatbotContainer.style.display = 'none';
        chatbotToggle.innerHTML = '<i class="fas fa-robot"></i>';
        exitDeleteMode();
      } else {
        chatbotContainer.style.display = 'flex';
        chatbotToggle.innerHTML = '<i class="fas fa-times"></i>';
        document.getElementById('chatInput').focus();
      }
    }

    function addMessage(message, isUser = false) {
      const messagesContainer = document.getElementById("chatbotMessages");
      const messageElement = document.createElement("div");
      messageElement.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
      messageElement.textContent = message;
      
      // Add speak button for all messages
      const speakButton = document.createElement("button");
      speakButton.className = "speak-btn";
      speakButton.innerHTML = '<i class="fas fa-volume-up"></i>';
      speakButton.title = "Speak this message";
      speakButton.onclick = function() {
        speakMessage(message);
      };
      
     // messageElement.appendChild(speakButton);
      messagesContainer.appendChild(messageElement);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
      chatHistory.push({ message, isUser, timestamp: new Date() });
    }

    function processUserMessage(message) {
      const lowerMessage = message.toLowerCase().trim();
      
      // Handle special commands
      if (lowerMessage === 'stop' || lowerMessage === 'stop speaking') {
        stopSpeaking();
        addMessage("Stopped speaking.", false);
        speakMessage("Okay, I've stopped speaking.");
        return;
      }
      
      if (lowerMessage === 'clear' || lowerMessage === 'clr' || lowerMessage === 'clear chat') {
        clearChat();
        return;
      }
      if(lowerMessage ==="ok" || lowerMessage ==="done"){
        const displaymsg="do you understood the command now try it"
        addMessage(displaymsg,false);
        speakMessage('do you understood the command now try it')
        return
      }
      if(lowerMessage==="thanks"){
        addMessage("you welcome, if anythings else how can i assist today tell the title and description of your post")
        speakMessage('you welcome, if anythings else how can i assist today tell the title and description of your post')
        return
      }
      if (lowerMessage === 'help' || lowerMessage === 'commands') {
        const helpMessage = "I understand these commands:\n• 'delete' - Delete a post\n• 'stop' - Stop speaking\n• 'clear' - Clear chat\n• 'title is [your title] description is [your description]' - Create post";
        addMessage(helpMessage, false);
        speakMessage("I understand commands like delete, stop, clear, and creating posts with title and description.");
        return;
      }
      
      // Handle delete mode
      if (deleteMode) {
        addMessage(message, true);
        
        if (lowerMessage === 'cancel' || lowerMessage === 'exit' || lowerMessage === 'back') {
          addMessage("Exited delete mode.", false);
          speakMessage("Okay, exited delete mode.");
          exitDeleteMode();
          return;
        }
        
        if (pendingDeletePost) {
          if (lowerMessage === 'yes' || lowerMessage === 'confirm' || lowerMessage === 'delete') {
            executePostDeletion();
          } else if (lowerMessage === 'no' || lowerMessage === 'cancel') {
            cancelPostDeletion();
          } else {
            addMessage("Please say 'yes' to confirm deletion or 'no' to cancel.", false);
            speakMessage("Please say yes to confirm deletion or no to cancel.");
          }
        } else {
          if (lowerMessage && lowerMessage !== 'delete') {
            showPostSuggestions(message);
          } else {
            showPostSuggestions();
          }
        }
        return;
      }
      
      // Handle delete command to enter delete mode
      if (lowerMessage.includes('delete') || lowerMessage.includes('remove')) {
        addMessage(message, true);
        enterDeleteMode();
        return;
      }
      
      // Handle post creation
      addMessage(message, true);
      
      let title = '';
      let description = '';
      
      const patterns = [
        /title\s+(?:is|:)\s*(.+?)\s*(?:description|desc)\s+(?:is|:)\s*(.+)/i,
        /description\s+(?:is|:)\s*(.+?)\s*(?:title)\s+(?:is|:)\s*(.+)/i,
        /(.+?)\s+(?:description|desc)\s+(.+)/i
      ];
      
      for (const pattern of patterns) {
        const match = message.match(pattern);
        if (match) {
          title = match[1] ? match[1].trim() : '';
          description = match[2] ? match[2].trim() : '';
          if (title && description) break;
        }
      }
      
      if (!title || !description) {
        const separators = [' description ', ' desc ', ' with description ', ' titled '];
        for (const sep of separators) {
          if (message.toLowerCase().includes(sep)) {
            const parts = message.split(new RegExp(sep, 'i'));
            if (parts.length >= 2) {
              title = parts[0].trim();
              description = parts[1].trim();
              break;
            }
          }
        }
      }
      
      if (title && description) {
        posts.push({ 
          id: Date.now(), 
          title, 
          description, 
          date: new Date().toISOString().split("T")[0], 
          image: "",
          userId: currentUser.id
        });
        savePosts();
        const successMessage = `Great! I created your post "${title}". You can view it on the home page.`;
        addMessage(successMessage, false);
        speakMessage(`Great! I've created your blog post titled ${title}. You can view it on the home page.`);
        notify("Post created via voice command!", "success");
        
        // Refresh the home page to show the new post
        showHome();
      } else {
        const helpMessage = "i don't understand what you say please follow the instruction , I need both a title and description to create a post. Try saying: 'Title is My Blog Post description is This is my content' or say 'delete' to remove posts.";
        addMessage(helpMessage, false);
        speakMessage("Please include both title and description. For example: Title is My Blog Post, description is This is my content. Or say delete to remove posts.");
      }
      
      document.getElementById('chatInput').value = '';
    }

    /* ---- UI Rendering Functions ---- */
    function showHome() {
      if (!currentUser) {
        showAuth();
        return;
      }
      
      editId = null;
      const container = document.getElementById("content");

      if (posts.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-blog"></i>
            <h2>No Posts Yet</h2>
            <p>Create your first blog post using the form or try our AI voice assistant!</p>
            <button class="submit-btn" onclick="showPostForm()" style="margin: 20px auto;">
              <i class="fas fa-plus"></i> Create Your First Post
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="page-title">
          <i class="fas fa-newspaper"></i> All Posts
        </div>
        <div class="search-container">
          <i class="fas fa-search search-icon"></i>
          <input type="text" class="search-input" placeholder="Search posts by title..." 
                 oninput="updateSearch(this.value)" />
        </div>
        <div id="postsGrid"></div>
      `;
      renderPosts();
    }

    function renderPosts() {
      const grid = document.getElementById("postsGrid");
      if (!grid) return;

      const filtered = posts.filter(post =>
        post.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-search"></i>
            <h2>No Posts Found</h2>
            <p>No posts match your search criteria. Try different keywords.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(post => `
        <div class="post-card">
          ${post.image ? `<img src="${post.image}" class="post-image" alt="${post.title}">` : ''}
          <div class="post-content">
            <h3 class="post-title">${post.title}</h3>
            <p class="post-description">${post.description}</p>
            <div class="post-date">
              <i class="far fa-calendar"></i> ${post.date}
            </div>
            <div class="post-actions">
              <button onclick="editPost(${post.id})" class="action-btn edit-btn">
                <i class="fas fa-edit"></i> Edit
              </button>
              <button onclick="promptDelete(${post.id})" class="action-btn delete-btn">
                <i class="fas fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </div>
      `).join("");
    }

    function updateSearch(query) {
      searchQuery = query;
      renderPosts();
    }

    function showPostForm() {
      if (!currentUser) {
        showAuth();
        return;
      }
      
      const post = editId ? posts.find(p => p.id === editId) : { title: "", description: "", image: "", date: "" };
      document.getElementById("content").innerHTML = `
        <div class="page-title">
          <i class="fas fa-${editId ? 'edit' : 'plus'}"></i> ${editId ? "Edit Post" : "New Post"}
        </div>
        <div class="form-container">
          <form id="postForm" onsubmit="savePost(event)">
            <div class="form-group">
              <label for="title"><i class="fas fa-heading"></i> Title</label>
              <input type="text" id="title" name="title" value="${post.title || ""}" required/>
            </div>
            <div class="form-group">
              <label for="description"><i class="fas fa-align-left"></i> Description</label>
              <textarea id="description" name="description" required>${post.description || ""}</textarea>
            </div>
            <div class="form-group">
              <label for="imageUpload"><i class="fas fa-image"></i> Image Upload</label>
              <input type="file" id="imageUpload" accept="image/*" onchange="previewImage(event)"/>
              <div class="image-preview-container">
                ${post.image ? `<img id="preview" src="${post.image}" />` : `<img id="preview" style="display:none;"/>`}
              </div>
            </div>
            <button type="submit" class="submit-btn">
              <i class="fas fa-${editId ? 'save' : 'plus'}"></i> ${editId ? "Update Post" : "Create Post"}
            </button>
          </form>
        </div>
      `;
    }

    /* ---- CRUD Operations ---- */
    function savePost(event) {
      event.preventDefault();
      const data = new FormData(event.target);
      const title = data.get("title");
      const description = data.get("description");
      const image = document.getElementById("preview").src.includes("base64") 
        ? document.getElementById("preview").src 
        : document.getElementById("preview").src !== "" ? document.getElementById("preview").src : "";

      if (editId) {
        const index = posts.findIndex(p => p.id === editId);
        posts[index] = { ...posts[index], title, description, image };
        notify("Post updated successfully", "success");
      } else {
        posts.push({ 
          id: Date.now(), 
          title, 
          description, 
          date: new Date().toISOString().split("T")[0], 
          image,
          userId: currentUser.id
        });
        notify("Post created successfully", "success");
      }
      savePosts();
      showHome();
    }

    function editPost(id) {
      if (!currentUser) {
        showAuth();
        return;
      }
      
      editId = id;
      showPostForm();
    }

    function promptDelete(id) {
      if (!currentUser) {
        showAuth();
        return;
      }
      
      deleteId = id;
      document.getElementById("deleteModal").style.display = "flex";
    }

    function confirmDelete() {
      posts = posts.filter(p => p.id !== deleteId);
      savePosts();
      notify("Post deleted successfully", "success");
      cancelDelete();
      showHome();
    }

    function cancelDelete() {
      deleteId = null;
      document.getElementById("deleteModal").style.display = "none";
    }

    /* ---- Notifications ---- */
    function notify(message, type) {
      const note = document.createElement("div");
      note.className = `notification ${type === "success" ? "success" : "error"}`;
      note.innerHTML = `
        <i class="fas fa-${type === "success" ? "check-circle" : "exclamation-circle"}"></i>
        <span>${message}</span>
      `;
      document.getElementById("notifications").appendChild(note);
      setTimeout(() => note.remove(), 4000);
    }

    /* ---- Image Preview ---- */
    function previewImage(event) {
      const file = event.target.files[0];
      const reader = new FileReader();
      reader.onload = e => {
        const img = document.getElementById("preview");
        img.src = e.target.result;
        img.style.display = "block";
      };
      if (file) reader.readAsDataURL(file);
    }

    /* ---- Event Listeners ---- */
    document.addEventListener('DOMContentLoaded', function() {
      const chatInput = document.getElementById('chatInput');
      if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
          if (e.key === 'Enter') {
            const message = this.value.trim();
            if (message) {
              processUserMessage(message);
              this.value = '';
            }
          }
        });
      }
      
      const voiceBtn = document.getElementById('voiceBtn');
      if (voiceBtn) {
        voiceBtn.addEventListener('click', startListening);
      }
      
      const ttsToggle = document.getElementById('ttsToggle');
      if (ttsToggle) {
        ttsToggle.addEventListener('click', toggleTTS);
      }
      
      initializeTTS();
      initializeSpeechRecognition();
      initializeAuth();
    });