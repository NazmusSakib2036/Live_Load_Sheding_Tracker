import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import useStore from '../store/useStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let socketInstance = null;

const useSocket = () => {
  const { setReports, addReport, removeReport, setStats, setConnected } = useStore();
  const socketRef = useRef(null);

  useEffect(() => {
    if (socketInstance && socketInstance.connected) {
      socketRef.current = socketInstance;
      return;
    }

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });

    socketInstance = socket;
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('request_initial_data');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('initial_data', ({ reports, stats }) => {
      setReports(reports);
      setStats(stats);
    });

    socket.on('new_report', (report) => {
      addReport(report);
    });

    socket.on('stats_update', (stats) => {
      setStats(stats);
    });

    socket.on('report_deleted', ({ id }) => {
      removeReport(id);
    });

    return () => {
      // Don't disconnect on component unmount — keep socket alive
    };
  }, []);

  return socketRef.current;
};

export default useSocket;
