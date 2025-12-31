import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Bot, User, Calendar, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '../lib/utils';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [appointmentData, setAppointmentData] = useState({
    property_id: '',
    name: '',
    phone: '',
    email: '',
    date: '',
    time: '',
    notes: ''
  });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Generate session ID on mount
  useEffect(() => {
    const storedSessionId = localStorage.getItem('chatSessionId');
    if (storedSessionId) {
      setSessionId(storedSessionId);
      // Optionally load chat history
      loadChatHistory(storedSessionId);
    } else {
      const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setSessionId(newSessionId);
      localStorage.setItem('chatSessionId', newSessionId);
    }
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatHistory = async (sid) => {
    try {
      const response = await fetch(`${API_URL}/api/chat/history/${sid}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp
        })));
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const sendMessage = async (message) => {
    if (!message.trim() || isLoading) return;

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: message,
          session_id: sessionId
        })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      
      const assistantMessage = {
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp,
        tool_used: data.tool_used
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Check if response mentions scheduling
      if (data.response.toLowerCase().includes('schedule') || 
          data.response.toLowerCase().includes('appointment') ||
          data.response.toLowerCase().includes('viewing')) {
        // Could show appointment form hint
      }

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const scheduleAppointment = async () => {
    if (!appointmentData.property_id || !appointmentData.name || !appointmentData.phone || !appointmentData.date || !appointmentData.time) {
      alert('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/chat/appointment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...appointmentData,
          session_id: sessionId
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `✅ ${data.message}\n\nAppointment Details:\n- Property: ${data.appointment.property_title}\n- Date: ${data.appointment.date}\n- Time: ${data.appointment.time}\n- Agent: ${data.appointment.agent_name} (${data.appointment.agent_phone})`,
          timestamp: new Date().toISOString()
        }]);
        setShowAppointmentForm(false);
        setAppointmentData({
          property_id: '',
          name: '',
          phone: '',
          email: '',
          date: '',
          time: '',
          notes: ''
        });
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error('Appointment error:', error);
      alert('Failed to schedule appointment');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(newSessionId);
    localStorage.setItem('chatSessionId', newSessionId);
  };

  const quickPrompts = [
    "Hi, I'm looking for a property",
    "I want to buy an apartment",
    "Looking to rent in Dubai Marina",
    "What's the market like in Downtown?"
  ];

  // Format message content with markdown-like styling
  const formatMessage = (content) => {
    // Handle bold text
    let formatted = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Handle links [text](url)
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-indigo-600 underline hover:text-indigo-800">$1</a>');
    // Handle line breaks
    formatted = formatted.replace(/\n/g, '<br/>');
    return formatted;
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button
        id="chat-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed z-[9999] w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110",
          isOpen 
            ? "bg-gray-700 hover:bg-gray-600" 
            : "bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700"
        )}
        style={{ position: 'fixed', bottom: '80px', right: '24px' }}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageCircle className="w-6 h-6 text-white" />
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed z-[9998] w-[380px] h-[550px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300" style={{ bottom: '150px', right: '24px' }}>
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">PropertySense AI</h3>
                <p className="text-indigo-100 text-xs">Your real estate assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAppointmentForm(!showAppointmentForm)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                title="Schedule Viewing"
              >
                <Calendar className="w-4 h-4 text-white" />
              </button>
              <button
                onClick={clearChat}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors text-xs text-white"
                title="New Chat"
              >
                New
              </button>
            </div>
          </div>

          {/* Appointment Form */}
          {showAppointmentForm && (
            <div className="p-4 bg-indigo-50 border-b border-indigo-100">
              <h4 className="font-medium text-sm text-indigo-900 mb-3">Schedule a Viewing</h4>
              <div className="space-y-2">
                <Input
                  placeholder="Property ID"
                  value={appointmentData.property_id}
                  onChange={(e) => setAppointmentData(prev => ({ ...prev, property_id: e.target.value }))}
                  className="text-sm h-8"
                />
                <Input
                  placeholder="Your Name *"
                  value={appointmentData.name}
                  onChange={(e) => setAppointmentData(prev => ({ ...prev, name: e.target.value }))}
                  className="text-sm h-8"
                />
                <Input
                  placeholder="Phone Number *"
                  value={appointmentData.phone}
                  onChange={(e) => setAppointmentData(prev => ({ ...prev, phone: e.target.value }))}
                  className="text-sm h-8"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    value={appointmentData.date}
                    onChange={(e) => setAppointmentData(prev => ({ ...prev, date: e.target.value }))}
                    className="text-sm h-8"
                  />
                  <Input
                    type="time"
                    value={appointmentData.time}
                    onChange={(e) => setAppointmentData(prev => ({ ...prev, time: e.target.value }))}
                    className="text-sm h-8"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={scheduleAppointment}
                    disabled={isLoading}
                    className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-xs"
                  >
                    {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Schedule'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowAppointmentForm(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                  <Bot className="w-8 h-8 text-indigo-500" />
                </div>
                <h4 className="font-semibold text-gray-800 mb-2">Hi! I'm your AI Property Agent</h4>
                <p className="text-sm text-gray-500 mb-4">
                  I can help you find properties, get market insights, compare listings, and schedule viewings.
                </p>
                <div className="space-y-2 w-full">
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => sendMessage(prompt)}
                      className="w-full text-left text-sm px-3 py-2 bg-gray-50 hover:bg-indigo-50 rounded-lg text-gray-700 hover:text-indigo-700 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((message, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex gap-3",
                      message.role === 'user' ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-indigo-600" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[80%] rounded-2xl px-4 py-2 text-sm",
                        message.role === 'user'
                          ? "bg-indigo-500 text-white rounded-br-md"
                          : message.isError
                            ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-md"
                            : "bg-gray-100 text-gray-800 rounded-bl-md"
                      )}
                    >
                      <div 
                        dangerouslySetInnerHTML={{ __html: formatMessage(message.content) }}
                        className="whitespace-pre-wrap break-words"
                      />
                      {message.tool_used && (
                        <div className="mt-2 pt-2 border-t border-gray-200/50 text-xs text-gray-500">
                          Used: {message.tool_used}
                        </div>
                      )}
                    </div>
                    {message.role === 'user' && (
                      <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-gray-200 bg-gray-50">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about properties..."
                disabled={isLoading}
                className="flex-1 text-sm bg-white"
              />
              <Button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                size="sm"
                className="bg-indigo-500 hover:bg-indigo-600 px-3"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
