(function (Scratch) {
  'use strict';

  let apiKey = '';
  let apiUrl = 'https://api.ai21.com/studio/v1/chat/completions';

  class AI21TurboChat {
    constructor() {
      this.chatHistories = {};
      this.currentChatID = null;
      this.defaultParams = {
        temperature: 0.7,
        maxTokens: 200,
        topP: 1
      };
      this.isTyping = false;
      this.lastTokensUsed = 0;
    }

    getInfo() {
      return {
        id: 'ai21turbochat',
        name: 'AI21 Turbo Chat',
        blocks: [
          {
            opcode: 'setApiKey',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Set API key to [KEY]',
            arguments: {
              KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'your-api-key-here' }
            }
          },
          {
            opcode: 'createChat',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Create new chat named [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'selectChat',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Select chat named [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'deleteChat',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Delete chat named [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'setSystemMessage',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Set system message of [CHATID] to [MSG]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' },
              MSG: { type: Scratch.ArgumentType.STRING, defaultValue: 'You are a helpful assistant.' }
            }
          },
          {
            opcode: 'sendMessage',
            blockType: Scratch.BlockType.REPORTER,
            text: 'Send to [CHATID]: [PROMPT]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' },
              PROMPT: { type: Scratch.ArgumentType.STRING, defaultValue: 'Hello!' }
            }
          },
          {
            opcode: 'resetChat',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Reset chat history for [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'exportChat',
            blockType: Scratch.BlockType.REPORTER,
            text: 'Export chat history of [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'importChat',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Import chat history into [CHATID] from JSON [JSON]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' },
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[]' }
            }
          },
          {
            opcode: 'listChats',
            blockType: Scratch.BlockType.REPORTER,
            text: 'List all chat names'
          },
          {
            opcode: 'setParameters',
            blockType: Scratch.BlockType.COMMAND,
            text: 'Set parameters for [CHATID]: temperature [TEMP] max tokens [MAX] top_p [TOPP]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' },
              TEMP: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0.7 },
              MAX: { type: Scratch.ArgumentType.NUMBER, defaultValue: 200 },
              TOPP: { type: Scratch.ArgumentType.NUMBER, defaultValue: 1 }
            }
          },
          {
            opcode: 'getLastTokensUsed',
            blockType: Scratch.BlockType.REPORTER,
            text: 'Last tokens used in [CHATID]',
            arguments: {
              CHATID: { type: Scratch.ArgumentType.STRING, defaultValue: 'chat1' }
            }
          },
          {
            opcode: 'isTyping',
            blockType: Scratch.BlockType.BOOLEAN,
            text: 'AI is typing'
          }
        ]
      };
    }

    setApiKey(args) {
      apiKey = args.KEY.trim();
    }

    createChat(args) {
      const chatID = args.CHATID.trim();
      if (!this.chatHistories[chatID]) {
        this.chatHistories[chatID] = {
          history: [{ role: 'system', content: 'You are a helpful assistant.' }],
          params: { ...this.defaultParams }
        };
      }
      this.currentChatID = chatID;
    }

    selectChat(args) {
      const chatID = args.CHATID.trim();
      if (this.chatHistories[chatID]) {
        this.currentChatID = chatID;
      }
    }

    deleteChat(args) {
      const chatID = args.CHATID.trim();
      if (this.chatHistories[chatID]) {
        delete this.chatHistories[chatID];
        if (this.currentChatID === chatID) this.currentChatID = null;
      }
    }

    setSystemMessage(args) {
      const chatID = args.CHATID.trim();
      const msg = args.MSG;
      if (!this.chatHistories[chatID]) return;
      // Replace or add system message at start
      if (this.chatHistories[chatID].history.length === 0) {
        this.chatHistories[chatID].history.push({ role: 'system', content: msg });
      } else {
        this.chatHistories[chatID].history[0] = { role: 'system', content: msg };
      }
    }

    sendMessage(args) {
      const chatID = args.CHATID.trim();
      const prompt = args.PROMPT;
      if (!apiKey) return Promise.resolve("Error: API key not set.");
      if (!this.chatHistories[chatID]) return Promise.resolve("Error: Chat not found.");

      const chat = this.chatHistories[chatID];

      // Add user message
      chat.history.push({ role: 'user', content: prompt });

      const body = {
        model: 'jamba-mini',
        messages: chat.history,
        temperature: chat.params.temperature,
        maxTokens: chat.params.maxTokens,
        topP: chat.params.topP
      };

      this.isTyping = true;
      return Scratch.fetch(apiUrl, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      })
        .then(res => res.ok ? res.json() : res.text().then(txt => `Error ${res.status}: ${txt}`))
        .then(data => {
          this.isTyping = false;

          if (!data.choices || !data.choices[0]) return 'Error: No response';

          const assistantReply = data.choices[0].message.content.trim();

          // Add assistant message to history
          chat.history.push({ role: 'assistant', content: assistantReply });

          // Save last tokens used (sum prompt + completion)
          this.lastTokensUsed = (data.usage?.total_tokens) || 0;

          return assistantReply;
        })
        .catch(err => {
          this.isTyping = false;
          return `Error: ${err.message}`;
        });
    }

    resetChat(args) {
      const chatID = args.CHATID.trim();
      if (!this.chatHistories[chatID]) return;
      this.chatHistories[chatID].history = [{ role: 'system', content: 'You are a helpful assistant.' }];
    }

    exportChat(args) {
      const chatID = args.CHATID.trim();
      if (!this.chatHistories[chatID]) return 'Error: Chat not found.';
      return JSON.stringify(this.chatHistories[chatID].history);
    }

    importChat(args) {
      const chatID = args.CHATID.trim();
      let json;
      try {
        json = JSON.parse(args.JSON);
      } catch {
        return; // ignore bad JSON
      }
      if (!Array.isArray(json)) return; // invalid format
      this.chatHistories[chatID] = {
        history: json,
        params: { ...this.defaultParams }
      };
    }

    listChats() {
      return JSON.stringify(Object.keys(this.chatHistories));
    }

    setParameters(args) {
      const chatID = args.CHATID.trim();
      if (!this.chatHistories[chatID]) return;
      this.chatHistories[chatID].params.temperature = Math.min(Math.max(args.TEMP, 0), 2);
      this.chatHistories[chatID].params.maxTokens = Math.min(Math.max(args.MAX, 1), 2048);
      this.chatHistories[chatID].params.topP = Math.min(Math.max(args.TOPP, 0), 1);
    }

    getLastTokensUsed(args) {
      return this.lastTokensUsed.toString();
    }

    isTyping() {
      return this.isTyping;
    }
  }

  Scratch.extensions.register(new AI21TurboChat());
})(Scratch);