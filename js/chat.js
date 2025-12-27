class MentalHealthChat {
    constructor() {
        this.apiKey = CONFIG?.OPENAI_API_KEY || 'sk-your-api-key-here';
        this.messages = [];
        this.init();
    }

    init() {
        this.createChatInterface();
        this.bindEvents();
        this.addWelcomeMessage();
    }

    createChatInterface() {
        const chatContainer = document.getElementById('chat-container');
        if (!chatContainer) return;

        chatContainer.innerHTML = `
            <div class="chat-header">
                <h3><i class="fas fa-heart"></i> Mental Health Support Chat</h3>
                <p>I'm here to listen and provide support. Remember, I'm an AI assistant and not a replacement for professional help.</p>
            </div>
            <div class="chat-messages" id="chat-messages"></div>
            <div class="chat-input-container">
                <input type="text" id="chat-input" placeholder="Type your message here..." maxlength="500">
                <button id="send-btn"><i class="fas fa-paper-plane"></i></button>
            </div>
            <div class="chat-disclaimer">
                <small>⚠️ If you're in crisis, please contact emergency services or a crisis hotline immediately.</small>
            </div>
        `;
    }

    bindEvents() {
        const sendBtn = document.getElementById('send-btn');
        const chatInput = document.getElementById('chat-input');

        sendBtn?.addEventListener('click', () => this.sendMessage());
        chatInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
    }

    addWelcomeMessage() {
        const welcomeMsg = {
            role: 'assistant',
            content: 'Hello! I\'m here to provide mental health support and guidance. How are you feeling today? Remember, if you\'re experiencing a crisis, please reach out to emergency services or a crisis hotline.'
        };
        this.displayMessage(welcomeMsg);
    }

    async sendMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;

        // Display user message
        this.displayMessage({ role: 'user', content: message });
        this.messages.push({ role: 'user', content: message });
        
        input.value = '';
        this.showTyping();

        try {
            // Check for crisis keywords
            if (CrisisSupport.checkForCrisis(message)) {
                CrisisSupport.showCrisisResources();
            }
            
            const response = await this.callOpenAI(message);
            this.hideTyping();
            this.displayMessage({ role: 'assistant', content: response });
            this.messages.push({ role: 'assistant', content: response });
        } catch (error) {
            this.hideTyping();
            // Simple fallback response without API
            const fallbackResponse = this.getFallbackResponse(message);
            this.displayMessage({ role: 'assistant', content: fallbackResponse });
        }
    }

    async callOpenAI(userMessage) {
        const systemPrompt = `You are a compassionate mental health support assistant. Provide empathetic, supportive responses while:
        - Being understanding and non-judgmental
        - Offering practical coping strategies
        - Encouraging professional help when appropriate
        - Never providing medical diagnoses
        - Recognizing crisis situations and directing to emergency services
        - Keeping responses concise but caring`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...this.messages.slice(-10), // Keep last 10 messages for context
                    { role: 'user', content: userMessage }
                ],
                max_tokens: 300,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            throw new Error('API request failed');
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    displayMessage(message) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.role}`;
        
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-content">
                <p>${this.formatMessage(message.content)}</p>
                <span class="message-time">${time}</span>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    formatMessage(content) {
        return content
            .replace(/\n/g, '<br>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>');
    }

    showTyping() {
        const messagesContainer = document.getElementById('chat-messages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message assistant typing';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = `
            <div class="message-content">
                <div class="typing-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        `;
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    getFallbackResponse(message) {
        const responses = [
            "Thank you for sharing. It's important to talk about how you're feeling. Have you considered speaking with a mental health professional?",
            "I hear you. Remember that seeking help is a sign of strength. There are people who want to support you.",
            "Your feelings are valid. If you're struggling, please reach out to a counselor, therapist, or trusted friend.",
            "It sounds like you're going through a difficult time. Professional support can make a real difference."
        ];
        return responses[Math.floor(Math.random() * responses.length)];
    }

    hideTyping() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
}

// Crisis detection and resources
class CrisisSupport {
    static crisisKeywords = [
        'suicide', 'kill myself', 'end it all', 'hurt myself', 'self harm',
        'want to die', 'no point living', 'better off dead'
    ];

    static checkForCrisis(message) {
        const lowerMessage = message.toLowerCase();
        return this.crisisKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    static showCrisisResources() {
        const modal = document.createElement('div');
        modal.className = 'crisis-modal';
        modal.innerHTML = `
            <div class="crisis-content">
                <h3>🚨 Crisis Resources</h3>
                <p><strong>If you're in immediate danger, call emergency services:</strong></p>
                <ul>
                    <li>Emergency: 911 (US)</li>
                    <li>Crisis Text Line: Text HOME to 741741</li>
                    <li>National Suicide Prevention Lifeline: 988</li>
                    <li>International Association for Suicide Prevention: <a href="https://www.iasp.info/resources/Crisis_Centres/">Find local resources</a></li>
                </ul>
                <button onclick="this.parentElement.parentElement.remove()">Close</button>
            </div>
        `;
        document.body.appendChild(modal);
    }
}

// Initialize chat when page loads
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('chat-container')) {
        new MentalHealthChat();
    }
});