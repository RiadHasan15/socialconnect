import React, { useState } from 'react';
import { EmojiPicker } from './EmojiPicker';
import { FileUploadModal } from './FileUploadModal';
import { useMessaging } from '../hooks/useMessaging';
import { useAuth } from '../helpers/useAuth';

interface MessagingInterfaceProps {
  onNewConversationClick: () => void;
}

const MessagingInterface: React.FC<MessagingInterfaceProps> = ({ onNewConversationClick }) => {
  const { user } = useAuth();
  const {
    conversations,
    spamMessages,
    currentConversation,
    currentMessages,
    sendMessage,
    selectConversation,
    moveFromSpam,
    clearCurrentConversation
  } = useMessaging();

  const [messageText, setMessageText] = useState('');
  const [activeTab, setActiveTab] = useState<'conversations' | 'spam'>('conversations');
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isFileUploadOpen, setIsFileUploadOpen] = useState(false);
  const [emojiPickerPosition, setEmojiPickerPosition] = useState({ top: 0, left: 0 });
  const [fileUploadPosition, setFileUploadPosition] = useState({ top: 0, left: 0 });
  const [attachedFile, setAttachedFile] = useState<File | null>(null);

  const handleEmojiClick = () => {
    setEmojiPickerPosition({ top: 200, left: 200 });
    setIsEmojiPickerOpen(true);
  };

  const handleFileUploadClick = () => {
    setFileUploadPosition({ top: 200, left: 200 });
    setIsFileUploadOpen(true);
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessageText(prev => prev + emoji);
  };

  const handleFileSelect = (file: File) => {
    setAttachedFile(file);
  };

  const handleSendMessage = async () => {
    if (!currentConversation || (!messageText.trim() && !attachedFile)) return;

    try {
      if (attachedFile) {
        await sendMessage(
          currentConversation.id,
          messageText.trim() || undefined,
          attachedFile.type.startsWith('image/') ? 'image' : 
          attachedFile.type.startsWith('video/') ? 'video' : 'file',
          undefined,
          attachedFile.name,
          attachedFile.size
        );
      } else {
        await sendMessage(currentConversation.id, messageText.trim());
      }

      setMessageText('');
      setAttachedFile(null);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
  };

  if (!currentConversation) {
    return (
      <div style={{
        height: '100vh',
        maxWidth: '900px',
        width: '90%',
        margin: '0 auto',
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa',
          borderRadius: '12px 12px 0 0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: '700', 
              margin: 0, 
              color: '#1a1a1a',
              marginRight: '20px'
            }}>Messages</h1>
            <input
              type="text"
              placeholder="Search conversations..."
              style={{
                flex: 1,
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '20px',
                outline: 'none',
                fontSize: '14px'
              }}
            />
            <div style={{
              position: 'relative',
              width: '40px',
              height: '40px',
              backgroundColor: '#007bff',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              cursor: 'pointer',
              fontSize: '20px',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
              transition: 'transform 0.2s ease',
              marginLeft: '12px'
            }}
            onClick={() => onNewConversationClick()}
            >
              +
              {/* Unread message notification badge */}
              {conversations.some(conv => conv.unread_count && conv.unread_count > 0) && (
                <div style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  border: '2px solid white',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}>
                  {conversations.reduce((total, conv) => total + (conv.unread_count || 0), 0)}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Tabs for Conversations and Spam */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa'
        }}>
          <button
            onClick={() => setActiveTab('conversations')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              color: activeTab === 'conversations' ? '#007bff' : '#6b7280',
              borderBottom: activeTab === 'conversations' ? '2px solid #007bff' : '2px solid transparent',
              backgroundColor: activeTab === 'conversations' ? 'white' : 'transparent'
            }}
          >
            Conversations ({conversations.length})
          </button>
          <button
            onClick={() => setActiveTab('spam')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              color: activeTab === 'spam' ? '#007bff' : '#6b7280',
              borderBottom: activeTab === 'spam' ? '2px solid #007bff' : '2px solid transparent',
              backgroundColor: activeTab === 'spam' ? 'white' : 'transparent'
            }}
          >
            Spam ({spamMessages.length})
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto' }}>
          {activeTab === 'conversations' ? (
            conversations.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#666', padding: '40px 20px' }}>
                No conversations yet. Click the + button to start a new conversation.
              </p>
            ) : (
              conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s ease',
                    borderBottom: '1px solid #f0f0f0'
                  }}
                  onClick={() => selectConversation(conversation)}
                >
                  <div style={{ position: 'relative' }}>
                    <img 
                      src={conversation.other_participant?.avatar_url || '/placeholder-user.jpg'} 
                      alt={conversation.other_participant?.display_name || 'User'} 
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        marginRight: '16px',
                        border: '2px solid #f0f0f0'
                      }} 
                    />
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#333' }}>
                        {conversation.other_participant?.display_name || conversation.other_participant?.username || 'Unknown User'}
                      </h3>
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        {conversation.updated_at ? new Date(conversation.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                      <p style={{ fontSize: '14px', color: '#666', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {conversation.last_message?.content || 'No messages yet'}
                      </p>
                      {conversation.unread_count && conversation.unread_count > 0 && (
                        <div style={{
                          backgroundColor: '#007bff',
                          color: 'white',
                          fontSize: '12px',
                          borderRadius: '12px',
                          width: '20px',
                          height: '20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginLeft: '8px'
                        }}>
                          {conversation.unread_count}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            spamMessages.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#666', padding: '40px 20px' }}>
                No spam messages.
              </p>
            ) : (
              spamMessages.map((message) => (
                <div
                  key={message.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s ease',
                    borderBottom: '1px solid #f0f0f0',
                    borderLeft: '3px solid #ef4444'
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <img 
                      src={message.sender?.avatar_url || '/placeholder-user.jpg'} 
                      alt={message.sender?.display_name || 'User'} 
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        marginRight: '16px',
                        border: '2px solid #f0f0f0'
                      }} 
                    />
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#333' }}>
                        {message.sender?.display_name || message.sender?.username || 'Unknown User'}
                      </h3>
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                      <p style={{ fontSize: '14px', color: '#666', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {message.content || 'File attachment'}
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          moveFromSpam(message.id);
                        }}
                        style={{
                          background: '#10b981',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          color: 'white',
                          fontSize: '12px',
                          cursor: 'pointer',
                          marginLeft: '8px'
                        }}
                      >
                        Move to Inbox
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={{
        height: '100vh',
        maxWidth: '900px',
        width: '90%',
        margin: '0 auto',
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid #e0e0e0',
        backgroundColor: '#f8f9fa',
        borderRadius: '12px 12px 0 0'
      }}>
        <button 
          onClick={clearCurrentConversation}
          style={{ 
            background: 'none', 
            border: 'none', 
            fontSize: '20px', 
            cursor: 'pointer',
            marginRight: '16px',
            color: '#007bff',
            padding: '8px',
            borderRadius: '50%'
          }}
        >
          ← Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <div style={{ position: 'relative' }}>
            <img 
              src={currentConversation?.other_participant?.avatar_url || '/placeholder-user.jpg'} 
              alt={currentConversation?.other_participant?.display_name || 'User'} 
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                objectFit: 'cover',
                marginRight: '16px',
                border: '2px solid #f0f0f0'
              }} 
            />
          </div>
          <div>
            <h2 style={{ 
              fontSize: '18px', 
              fontWeight: '600', 
              margin: 0,
              color: '#1a1a1a'
            }}>{currentConversation?.other_participant?.display_name || currentConversation?.other_participant?.username || 'Unknown User'}</h2>
            <p style={{ 
              fontSize: '14px', 
              color: '#28a745', 
              margin: 0,
              fontWeight: '500'
            }}>
              Active now
            </p>
          </div>
        </div>
      </div>

      <div style={{ 
        flex: 1, 
        padding: '24px', 
        overflow: 'auto',
        display: 'flex', 
        flexDirection: 'column',
        backgroundImage: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
      }}>
        {currentMessages.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666' }}>No messages yet. Start the conversation!</p>
        ) : (
          currentMessages.map((message) => (
            <div key={message.id} style={{
              display: 'flex',
              justifyContent: message.sender_id === user?.id ? 'flex-end' : 'flex-start',
              marginBottom: '12px'
            }}>
              <div style={{
                maxWidth: '60%',
                padding: '12px 20px',
                borderRadius: message.sender_id === user?.id ? '20px 20px 5px 20px' : '20px 20px 20px 5px',
                backgroundColor: message.sender_id === user?.id ? '#007bff' : 'white',
                color: message.sender_id === user?.id ? 'white' : '#333',
                fontSize: '15px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}>
                <p style={{ margin: '0 0 6px 0' }}>{message.content}</p>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: message.sender_id === user?.id ? 'flex-end' : 'flex-start',
                  gap: '4px'
                }}>
                  <span style={{ fontSize: '11px', opacity: 0.7 }}>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {message.sender_id === user?.id && (
                    <span style={{ fontSize: '12px', opacity: 0.8 }}>
                      {message.read_at ? '✓✓' : '✓'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* File Preview */}
      {attachedFile && (
        <div style={{
          padding: '12px 24px',
          borderTop: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            backgroundColor: '#e5e7eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px'
          }}>
            {attachedFile.type.startsWith('image/') ? '🖼️' : '🎥'}
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: '14px', fontWeight: 500, color: '#111827', margin: '0 0 2px 0' }}>
              {attachedFile.name}
            </p>
            <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
              {Math.round(attachedFile.size / 1024)} KB
            </p>
          </div>
          <button
            onClick={removeAttachedFile}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              color: '#6b7280',
              fontSize: '16px'
            }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{
        padding: '20px 24px',
        borderTop: '1px solid #e0e0e0',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        backgroundColor: 'white',
        borderRadius: '0 0 12px 12px'
      }}>
        <button 
          onClick={handleFileUploadClick}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background-color 0.2s ease'
          }}
        >📎</button>
        <input
          type="text"
          placeholder="Type a message..."
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleSendMessage();
            }
          }}
          style={{
            flex: 1,
            padding: '14px 20px',
            borderRadius: '25px',
            border: '1px solid #e0e0e0',
            outline: 'none',
            fontSize: '15px',
            backgroundColor: '#f8f9fa',
            transition: 'all 0.2s ease'
          }}
          onFocus={(e) => {
            e.currentTarget.style.backgroundColor = 'white';
            e.currentTarget.style.borderColor = '#007bff';
          }}
          onBlur={(e) => {
            e.currentTarget.style.backgroundColor = '#f8f9fa';
            e.currentTarget.style.borderColor = '#e0e0e0';
          }}
        />
        <button 
          onClick={handleEmojiClick}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background-color 0.2s ease'
          }}
        >😊</button>
        <button 
          onClick={handleSendMessage}
          style={{
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: '48px',
            height: '48px',
            cursor: 'pointer',
            fontSize: '18px',
            boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
            transition: 'transform 0.2s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          →
        </button>
      </div>
    </div>

    {/* File Upload Modal */}
    <FileUploadModal
      isOpen={isFileUploadOpen}
      onClose={() => setIsFileUploadOpen(false)}
      onFileSelect={handleFileSelect}
      position={fileUploadPosition}
    />

    {/* Emoji Picker */}
    <EmojiPicker
      isOpen={isEmojiPickerOpen}
      onClose={() => setIsEmojiPickerOpen(false)}
      onEmojiSelect={handleEmojiSelect}
      position={emojiPickerPosition}
    />

    </>
  );
};

export default MessagingInterface;