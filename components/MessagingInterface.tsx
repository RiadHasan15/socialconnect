import React, { useState } from 'react';

interface Contact {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
  online: boolean;
}

const MessagingInterface = () => {
  const [selectedChat, setSelectedChat] = useState<Contact | null>(null);

  const contacts: Contact[] = [
    {
      id: '1',
      name: 'Sarah Johnson',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      lastMessage: 'Hey, how are you doing?',
      timestamp: '2:30 PM',
      unread: 2,
      online: true
    },
    {
      id: '2',
      name: 'Mike Chen',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      lastMessage: 'Thanks for the help!',
      timestamp: '1:15 PM',
      unread: 0,
      online: false
    },
    {
      id: '3',
      name: 'Emma Davis',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
      lastMessage: 'See you tomorrow',
      timestamp: '12:45 PM',
      unread: 1,
      online: true
    },
    {
      id: '4',
      name: 'Alex Rodriguez',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      lastMessage: 'Perfect! Let me know',
      timestamp: 'Yesterday',
      unread: 0,
      online: false
    }
  ];

  const messages = [
    { id: '1', text: 'Hey! How are you doing today? 😊', sender: 'them', timestamp: '2:25 PM', read: true },
    { id: '2', text: "I'm doing great, thanks for asking! Just finished work", sender: 'me', timestamp: '2:27 PM', read: true },
    { id: '3', text: "That's awesome! Any plans for the weekend?", sender: 'them', timestamp: '2:28 PM', read: true },
    { id: '4', text: 'Thinking about going hiking in the mountains. Want to join? 🏔️', sender: 'me', timestamp: '2:30 PM', read: false },
    { id: '5', text: "Absolutely! That sounds amazing. What time should we meet?", sender: 'them', timestamp: '2:32 PM', read: false },
    { id: '6', text: 'How about 8 AM at the parking lot? We can grab coffee first ☕', sender: 'me', timestamp: '2:35 PM', read: false }
  ];

  const containerStyle: React.CSSProperties = {
    height: '100vh',
    maxWidth: window.innerWidth > 768 ? '900px' : '400px',
    width: window.innerWidth > 768 ? '90%' : '100%',
    margin: '0 auto',
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: window.innerWidth > 768 ? '12px' : '0',
    boxShadow: window.innerWidth > 768 ? '0 4px 20px rgba(0,0,0,0.1)' : 'none',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  };

  const headerStyle: React.CSSProperties = {
    padding: '20px 24px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backdropFilter: 'blur(10px)',
    borderRadius: window.innerWidth > 768 ? '12px 12px 0 0' : '0'
  };

  const contactStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    padding: window.innerWidth > 768 ? '16px 24px' : '12px 16px',
    borderBottom: '1px solid #f0f0f0',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    position: 'relative'
  };

  const avatarStyle: React.CSSProperties = {
    width: window.innerWidth > 768 ? '60px' : '50px',
    height: window.innerWidth > 768 ? '60px' : '50px',
    borderRadius: '50%',
    objectFit: 'cover',
    marginRight: window.innerWidth > 768 ? '16px' : '12px',
    border: '2px solid #f0f0f0'
  };

  const messageStyle: React.CSSProperties = {
    padding: window.innerWidth > 768 ? '12px 20px' : '8px 16px',
    margin: window.innerWidth > 768 ? '6px 12px' : '4px 8px',
    borderRadius: '20px',
    maxWidth: window.innerWidth > 768 ? '60%' : '70%',
    wordWrap: 'break-word',
    fontSize: window.innerWidth > 768 ? '15px' : '14px',
    lineHeight: '1.4',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    position: 'relative'
  };

  const myMessageStyle: React.CSSProperties = {
    ...messageStyle,
    backgroundColor: '#007bff',
    color: 'white',
    marginLeft: 'auto',
    textAlign: 'left',
    borderBottomRightRadius: '8px'
  };

  const theirMessageStyle: React.CSSProperties = {
    ...messageStyle,
    backgroundColor: '#f1f3f5',
    color: '#333',
    marginRight: 'auto',
    borderBottomLeftRadius: '8px'
  };

  if (!selectedChat) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <h1 style={{ 
              fontSize: window.innerWidth > 768 ? '24px' : '20px', 
              fontWeight: '700', 
              margin: 0, 
              color: '#1a1a1a',
              marginRight: '20px'
            }}>Messages</h1>
            {window.innerWidth > 768 && (
              <input
                type="text"
                placeholder="Search conversations..."
                style={{
                  flex: 1,
                  maxWidth: '300px',
                  padding: '10px 16px',
                  borderRadius: '20px',
                  border: '1px solid #e0e0e0',
                  outline: 'none',
                  fontSize: '14px',
                  backgroundColor: '#f8f9fa'
                }}
              />
            )}
          </div>
          <div style={{
            width: window.innerWidth > 768 ? '40px' : '32px',
            height: window.innerWidth > 768 ? '40px' : '32px',
            backgroundColor: '#007bff',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            cursor: 'pointer',
            fontSize: window.innerWidth > 768 ? '20px' : '16px',
            fontWeight: 'bold',
            boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
            transition: 'transform 0.2s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >+</div>
        </div>
        
        <div style={{ flex: 1, overflow: 'auto' }}>
          {contacts.map((contact) => (
            <div
              key={contact.id}
              style={contactStyle}
              onClick={() => setSelectedChat(contact)}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ position: 'relative' }}>
                <img src={contact.avatar} alt={contact.name} style={avatarStyle} />
                {contact.online && (
                  <div style={{
                    position: 'absolute',
                    bottom: '2px',
                    right: '2px',
                    width: '14px',
                    height: '14px',
                    backgroundColor: '#28a745',
                    borderRadius: '50%',
                    border: '2px solid white'
                  }}></div>
                )}
              </div>
              
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', margin: 0, color: '#333' }}>
                    {contact.name}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    {contact.timestamp}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <p style={{ fontSize: '14px', color: '#666', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {contact.lastMessage}
                  </p>
                  {contact.unread > 0 && (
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
                      {contact.unread}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {/* Chat Header */}
      <div style={headerStyle}>
        <button 
          onClick={() => setSelectedChat(null)}
          style={{ 
            background: 'none', 
            border: 'none', 
            fontSize: window.innerWidth > 768 ? '20px' : '18px', 
            cursor: 'pointer',
            marginRight: window.innerWidth > 768 ? '16px' : '12px',
            color: '#007bff',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background-color 0.2s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f8ff'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          ← Back
        </button>
        <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <div style={{ position: 'relative' }}>
            <img src={selectedChat.avatar} alt={selectedChat.name} style={{
              width: window.innerWidth > 768 ? '50px' : '40px',
              height: window.innerWidth > 768 ? '50px' : '40px',
              borderRadius: '50%',
              objectFit: 'cover',
              marginRight: window.innerWidth > 768 ? '16px' : '12px',
              border: '2px solid #f0f0f0'
            }} />
            {selectedChat.online && (
              <div style={{
                position: 'absolute',
                bottom: '2px',
                right: window.innerWidth > 768 ? '18px' : '14px',
                width: '12px',
                height: '12px',
                backgroundColor: '#28a745',
                borderRadius: '50%',
                border: '2px solid white'
              }}></div>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ 
              fontSize: window.innerWidth > 768 ? '18px' : '16px', 
              fontWeight: '600', 
              margin: 0,
              color: '#1a1a1a'
            }}>{selectedChat.name}</h2>
            <p style={{ 
              fontSize: window.innerWidth > 768 ? '14px' : '12px', 
              color: selectedChat.online ? '#28a745' : '#666', 
              margin: 0,
              fontWeight: selectedChat.online ? '500' : 'normal'
            }}>
              {selectedChat.online ? 'Active now' : 'Last seen recently'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ 
        flex: 1, 
        padding: window.innerWidth > 768 ? '24px' : '16px', 
        overflow: 'auto', 
        display: 'flex', 
        flexDirection: 'column',
        backgroundImage: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        backgroundAttachment: 'fixed'
      }}>
        {messages.map((message, index) => (
          <div key={message.id} style={{
            ...message.sender === 'me' ? myMessageStyle : theirMessageStyle,
            marginBottom: window.innerWidth > 768 ? '12px' : '8px'
          }}>
            <p style={{ margin: '0 0 6px 0' }}>{message.text}</p>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: message.sender === 'me' ? 'flex-end' : 'flex-start',
              gap: '4px'
            }}>
              <span style={{ fontSize: '11px', opacity: 0.7 }}>{message.timestamp}</span>
              {message.sender === 'me' && (
                <span style={{ fontSize: '12px', opacity: 0.8 }}>
                  {message.read ? '✓✓' : '✓'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Message Input */}
      <div style={{
        padding: window.innerWidth > 768 ? '20px 24px' : '16px',
        borderTop: '1px solid #e0e0e0',
        display: 'flex',
        alignItems: 'center',
        gap: window.innerWidth > 768 ? '16px' : '12px',
        backgroundColor: 'white',
        borderRadius: window.innerWidth > 768 ? '0 0 12px 12px' : '0'
      }}>
        {window.innerWidth > 768 && (
          <button style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background-color 0.2s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f8ff'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >📎</button>
        )}
        <input
          type="text"
          placeholder="Type a message..."
          style={{
            flex: 1,
            padding: window.innerWidth > 768 ? '14px 20px' : '12px 16px',
            borderRadius: '25px',
            border: '1px solid #e0e0e0',
            outline: 'none',
            fontSize: window.innerWidth > 768 ? '15px' : '14px',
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
        {window.innerWidth > 768 && (
          <button style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background-color 0.2s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f8ff'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >😊</button>
        )}
        <button style={{
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: window.innerWidth > 768 ? '48px' : '40px',
          height: window.innerWidth > 768 ? '48px' : '40px',
          cursor: 'pointer',
          fontSize: window.innerWidth > 768 ? '18px' : '16px',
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
  );
};

export default MessagingInterface;