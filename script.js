document.addEventListener('DOMContentLoaded', () => {
    const mainContent = document.getElementById('main-content');
    const navButtons = document.querySelectorAll('.nav-btn');
    const toastContainer = document.getElementById('toast-container');

    // --- Tab Switching ---
    navButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.dataset.tab;

            // Deactivate all tabs and buttons
            document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
            navButtons.forEach(btn => btn.classList.remove('active'));

            // Activate the target tab and button
            document.getElementById(targetTab).classList.add('active');
            button.classList.add('active');
        });
    });

    // --- Toast Notifications ---
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toastContainer.appendChild(toast);

        // Animate in
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Animate out and remove
        setTimeout(() => {
            toast.classList.remove('show');
            toast.addEventListener('transitionend', () => toast.remove());
        }, 3000);
    }

    // --- Settings ---
    const botTokenInput = document.getElementById('bot-token');
    const chatIdsTextarea = document.getElementById('chat-ids');
    const proxyUrlInput = document.getElementById('proxy-url');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const themeToggle = document.getElementById('theme-toggle');

    function saveSettings() {
        localStorage.setItem('botToken', botTokenInput.value);
        localStorage.setItem('chatIds', chatIdsTextarea.value);
        localStorage.setItem('proxyUrl', proxyUrlInput.value);
        showToast('Settings saved!');
    }

    function loadSettings() {
        botTokenInput.value = localStorage.getItem('botToken') || '';
        chatIdsTextarea.value = localStorage.getItem('chatIds') || '';
        proxyUrlInput.value = localStorage.getItem('proxyUrl') || '';

        // Load theme
        const lightModeEnabled = localStorage.getItem('lightMode') === 'true';
        themeToggle.checked = !lightModeEnabled; // In UI, checked means dark mode
        document.body.classList.toggle('light-mode', lightModeEnabled);
    }

    saveSettingsBtn.addEventListener('click', saveSettings);

    themeToggle.addEventListener('change', () => {
        const isLightMode = !themeToggle.checked;
        document.body.classList.toggle('light-mode', isLightMode);
        localStorage.setItem('lightMode', isLightMode);
        showToast(isLightMode ? 'Light mode enabled' : 'Dark mode enabled');
    });

    // --- Telegram API ---
    const logsContainer = document.getElementById('logs-container');

    async function telegramApiCall(method, params = {}) {
        const token = localStorage.getItem('botToken');
        if (!token) {
            showToast('Bot token is not set!');
            addLog('Error: Bot token is not set.');
            return;
        }

        const proxy = localStorage.getItem('proxyUrl') || '';
        const url = `${proxy}https://api.telegram.org/bot${token}/${method}`;

        addLog(`Calling API: ${method}`);

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params),
            });

            const data = await response.json();
            addLog(`Response: ${JSON.stringify(data, null, 2)}`);

            if(data.ok) {
                showToast(`${method} successful!`);
            } else {
                showToast(`Error: ${data.description}`);
            }
        } catch (error) {
            addLog(`Network Error: ${error.message}`);
            showToast('Network error. Check console or proxy.');
        }
    }

    function addLog(message) {
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';

        const timestamp = document.createElement('span');
        timestamp.className = 'timestamp';
        timestamp.textContent = new Date().toLocaleTimeString();

        const logMessage = document.createElement('pre');
        logMessage.textContent = message;

        logEntry.appendChild(timestamp);
        logEntry.appendChild(logMessage);

        logsContainer.prepend(logEntry);
    }

    // --- Dashboard ---
    const sendMessageBtn = document.getElementById('send-message-btn');
    const customMessageTextarea = document.getElementById('custom-message');
    const quickCommandButtons = document.querySelectorAll('.quick-commands .btn');

    sendMessageBtn.addEventListener('click', () => {
        const message = customMessageTextarea.value;
        const chatIds = (localStorage.getItem('chatIds') || '').split('\n').filter(id => id.trim() !== '');

        if (!message) {
            showToast('Message is empty.');
            return;
        }
        if (chatIds.length === 0) {
            showToast('No chat IDs saved in settings.');
            return;
        }

        chatIds.forEach(chatId => {
            telegramApiCall('sendMessage', { chat_id: chatId.trim(), text: message });
        });
        customMessageTextarea.value = '';
    });

    quickCommandButtons.forEach(button => {
        button.addEventListener('click', () => {
            const command = button.dataset.command;
            const chatIds = (localStorage.getItem('chatIds') || '').split('\n').filter(id => id.trim() !== '');

            if (chatIds.length === 0) {
                showToast('No chat IDs saved in settings.');
                return;
            }

            chatIds.forEach(chatId => {
                telegramApiCall('sendMessage', { chat_id: chatId.trim(), text: command });
            });
        });
    });

    // --- Commands ---
    const saveCommandBtn = document.getElementById('save-command-btn');
    const commandTriggerInput = document.getElementById('command-trigger');
    const commandMessageTextarea = document.getElementById('command-message');
    const commandButtonsInput = document.getElementById('command-buttons');
    const savedCommandsContainer = document.getElementById('saved-commands');

    let savedCommands = [];

    function renderCommands() {
        savedCommandsContainer.innerHTML = '';
        savedCommands.forEach((cmd, index) => {
            const cmdEl = document.createElement('div');
            cmdEl.className = 'saved-command';
            cmdEl.innerHTML = `
                <strong>${cmd.trigger}</strong>
                <p>${cmd.message}</p>
                <button class="btn-delete" data-index="${index}">Delete</button>
            `;
            savedCommandsContainer.appendChild(cmdEl);
        });

        // Add event listeners to delete buttons
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', (e) => {
                const index = e.target.dataset.index;
                savedCommands.splice(index, 1);
                localStorage.setItem('savedCommands', JSON.stringify(savedCommands));
                renderCommands();
                showToast('Command deleted.');
            });
        });
    }

    function saveCommand() {
        const trigger = commandTriggerInput.value.trim();
        const message = commandMessageTextarea.value.trim();

        if (!trigger || !message) {
            showToast('Command trigger and message cannot be empty.');
            return;
        }

        savedCommands.push({
            trigger,
            message,
            buttons: commandButtonsInput.value.trim()
        });

        localStorage.setItem('savedCommands', JSON.stringify(savedCommands));
        renderCommands();
        showToast('Command saved!');

        // Clear inputs
        commandTriggerInput.value = '';
        commandMessageTextarea.value = '';
        commandButtonsInput.value = '';
    }

    function loadCommands() {
        savedCommands = JSON.parse(localStorage.getItem('savedCommands')) || [];
        renderCommands();
    }

    saveCommandBtn.addEventListener('click', saveCommand);


    // --- Initial Load ---
    loadSettings();
    loadCommands();
    // Activate the first tab by default
    document.querySelector('.nav-btn[data-tab="dashboard-tab"]').click();
});
