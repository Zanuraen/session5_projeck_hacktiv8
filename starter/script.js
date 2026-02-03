const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

let conversation = [];

/**
 * Parses a simple Markdown-like text into HTML.
 * - **text** -> <strong>text</strong>
 * - * item -> <ul><li>item</li></ul>
 * - **1. Title** -> <h3>1. Title</h3>
 * @param {string} text The text to parse.
 * @returns {string} The resulting HTML.
 */
const parseSimpleMarkdown = (text) => {
    const lines = text.split('\n');
    let html = '';
    let inList = false;

    lines.forEach(line => {
        // Skip empty lines
        if (line.trim() === '') return;

        // Headings: **1. Text:** -> <h3>1. Text:</h3>
        if (line.match(/^\s*\*\*\d+\..*:\*\*$/)) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            // Remove the asterisks and trim
            html += `<h3>${line.replace(/\*\*/g, '').trim()}</h3>`;
            return;
        }

        // List items: * **Why?** ...
        if (line.match(/^\s*\*/)) {
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            // Process bold inside the list item
            const listItemContent = line.replace(/^\s*\*/, '').trim()
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html += `<li>${listItemContent}</li>`;
        } else {
            // If we were in a list, close it
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            // Regular paragraphs, also process bold
            const paragraphContent = line.trim().replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html += `<p>${paragraphContent}</p>`;
        }
    });

    // Close any open list at the end
    if (inList) {
        html += '</ul>';
    }

    return html;
};

const addMessage = (text, sender, isHtml = false) => {
    const message = document.createElement('div');
    message.classList.add('chat-message');
    message.classList.add(sender === 'user' ? 'user-message' : 'bot-message');

    if (isHtml) {
        message.innerHTML = text;
    } else {
        message.innerText = text;
    }

    chatBox.appendChild(message);
    chatBox.scrollTop = chatBox.scrollHeight;
    return message;
};

const handleChat = async (e) => {
    e.preventDefault();
    const userMessage = userInput.value.trim();
    if (!userMessage) return;

    addMessage(userMessage, 'user');
    conversation.push({ role: 'user', text: userMessage });
    userInput.value = '';

    const thinkingMessage = addMessage('Thinking...', 'bot');

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ conversation }),
        });

        if (!response.ok) {
            throw new Error('Failed to get response from server.');
        }

        const data = await response.json();

        if (data.result) {
            // Parse the result and update the thinking message with HTML
            thinkingMessage.innerHTML = parseSimpleMarkdown(data.result);
            conversation.push({ role: 'model', text: data.result });
        } else {
            thinkingMessage.innerText = 'Sorry, no response received.';
        }
    } catch (error) {
        thinkingMessage.innerText = error.message || 'Failed to get response from server.';
        console.error('Error:', error);
    } finally {
        // Ensure the thinking message ID or class is removed if it had one
        chatBox.scrollTop = chatBox.scrollHeight;
    }
};

chatForm.addEventListener('submit', handleChat);
