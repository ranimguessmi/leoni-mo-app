import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user) return;

    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
    socketRef.current = io(SOCKET_URL, { transports: ['websocket'] });

    socketRef.current.emit('join', { role: user.role, userId: user.id });

    socketRef.current.on('new_reclamation', (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        type: 'new_reclamation',
        message: `Nouvelle réclamation de ${data.operateur?.prenom} - Poste: ${data.reclamation.poste}`,
        data: data.reclamation,
        read: false,
        time: new Date()
      }, ...prev]);
    });

    socketRef.current.on('reclamation_resolved', (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        type: 'resolved',
        message: `Votre réclamation a été résolue`,
        data: data.reclamation,
        read: false,
        time: new Date()
      }, ...prev]);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user]);

  const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  const clearNotification = (id) => setNotifications(prev => prev.filter(n => n.id !== id));

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, notifications, markAllRead, clearNotification }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
