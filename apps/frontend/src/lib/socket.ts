import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSocket(accessToken: string): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_API_URL, {
      autoConnect: false,
      withCredentials: true,
    });
  }

  socket.auth = { token: accessToken };

  console.log('SOCKET: ', socket.auth);

  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
}

export function getSocket(): Socket | null {
  return socket;
}
