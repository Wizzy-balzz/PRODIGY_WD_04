import {
  createRoom,
  getRoomDetails,
  getRoomMemberIds,
  joinRoom,
  leaveRoom,
  listPublicRooms,
  listUserRooms,
  removeRoomMember,
  toggleRoomMute,
  updateRoom,
} from '../services/roomService.js';
import { getUserById } from '../services/authService.js';
import { emitToUsers } from '../websocket/wsServer.js';
import { asyncHandler } from '../utils/errors.js';

export const create = asyncHandler(async (req, res) => {
  const room = await createRoom(req.session.userId, req.body);
  res.status(201).json({ success: true, data: { room } });
});

export const listPublic = asyncHandler(async (req, res) => {
  const rooms = await listPublicRooms(req.session.userId, req.query.q || '');
  res.json({ success: true, data: { rooms } });
});

export const listMine = asyncHandler(async (req, res) => {
  const rooms = await listUserRooms(req.session.userId);
  res.json({ success: true, data: { rooms } });
});

export const getOne = asyncHandler(async (req, res) => {
  const room = await getRoomDetails(Number(req.params.id), req.session.userId);
  res.json({ success: true, data: { room } });
});

export const join = asyncHandler(async (req, res) => {
  const roomId = Number(req.params.id);
  const room = await joinRoom(roomId, req.session.userId);
  const user = await getUserById(req.session.userId);
  const memberIds = await getRoomMemberIds(roomId);
  emitToUsers(
    memberIds,
    'room:member_joined',
    {
      roomId,
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        avatarUrl: user.avatarUrl,
      },
    },
    req.session.userId
  );
  res.json({ success: true, data: { room } });
});

export const leave = asyncHandler(async (req, res) => {
  const roomId = Number(req.params.id);
  const memberIds = await getRoomMemberIds(roomId);
  const result = await leaveRoom(roomId, req.session.userId);
  emitToUsers(
    memberIds,
    'room:member_left',
    { roomId, userId: req.session.userId },
    req.session.userId
  );
  res.json({ success: true, data: result });
});

export const removeMember = asyncHandler(async (req, res) => {
  const room = await removeRoomMember(
    Number(req.params.id),
    req.session.userId,
    Number(req.params.userId)
  );
  res.json({ success: true, data: { room } });
});

export const update = asyncHandler(async (req, res) => {
  const room = await updateRoom(Number(req.params.id), req.session.userId, req.body);
  res.json({ success: true, data: { room } });
});

export const mute = asyncHandler(async (req, res) => {
  const result = await toggleRoomMute(
    Number(req.params.id),
    req.session.userId,
    Boolean(req.body.isMuted)
  );
  res.json({ success: true, data: result });
});
