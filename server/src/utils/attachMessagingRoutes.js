const messaging = require('../services/messaging');

/**
 * Mounts the standard private-messaging endpoints (search users, list/start
 * conversations, list/send/edit/unsend messages) onto an existing router.
 * Every role (trustee, treasurer, secretary, pro, member) gets an identical
 * messaging experience — this keeps that logic defined once instead of
 * copy-pasted five times across the route files.
 *
 * Expects the router to already have `authenticate` (and typically
 * `requireRole`) applied via `router.use(...)` before this is called.
 *
 * @param {import('express').Router} router
 * @param {string} basePath - e.g. '' (mounted at /api/trustee) or '/other-staff'
 */
function attachMessagingRoutes(router) {
  /**
   * GET /users?search=
   * Search across all users (any role) to start a new conversation with.
   */
  router.get('/users', async (req, res) => {
    try {
      const users = await messaging.searchUsers(req.query.search, req.user.sub);
      return res.json(users);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to search users.' });
    }
  });

  /**
   * GET /conversations
   * All conversations this user belongs to, most recent first, with unread counts.
   */
  router.get('/conversations', async (req, res) => {
    try {
      const convos = await messaging.listConversationsForUser(req.user.sub);
      return res.json(convos);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch conversations.' });
    }
  });

  /**
   * POST /conversations
   * Body: { otherUserId } — starts (or returns existing) conversation.
   */
  router.post('/conversations', async (req, res) => {
    try {
      const { otherUserId } = req.body;
      if (!otherUserId) return res.status(400).json({ error: 'otherUserId is required.' });
      const convo = await messaging.startOrGetConversation(req.user.sub, otherUserId);
      return res.status(201).json(convo);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to start conversation.' });
    }
  });

  /**
   * GET /conversations/:id/messages
   */
  router.get('/conversations/:id/messages', async (req, res) => {
    try {
      const convo = await messaging.getConversationForParticipant(req.params.id, req.user.sub);
      if (!convo) return res.status(404).json({ error: 'Conversation not found.' });

      const messages = await messaging.listMessages(req.params.id, req.user.sub);
      return res.json(messages);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch messages.' });
    }
  });

  /**
   * POST /conversations/:id/messages
   * Body: { body }
   */
  router.post('/conversations/:id/messages', async (req, res) => {
    try {
      const { body } = req.body;
      if (!body || !body.trim()) return res.status(400).json({ error: 'Message body is required.' });

      const convo = await messaging.getConversationForParticipant(req.params.id, req.user.sub);
      if (!convo) return res.status(404).json({ error: 'Conversation not found.' });

      const message = await messaging.sendMessage(req.params.id, req.user.sub, body);
      return res.status(201).json(message);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  /**
   * PATCH /conversations/:id/messages/:messageId
   * Body: { body } — edits a message this user sent; stamps edited_at.
   */
  router.patch('/conversations/:id/messages/:messageId', async (req, res) => {
    try {
      const { body } = req.body;
      if (!body || !body.trim()) return res.status(400).json({ error: 'Message body is required.' });

      const result = await messaging.editMessage(req.params.id, req.params.messageId, req.user.sub, body);
      if (result.notFound) return res.status(404).json({ error: 'Message not found.' });
      if (result.alreadyDeleted) return res.status(409).json({ error: 'Cannot edit an unsent message.' });

      return res.json(result.data);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to edit message.' });
    }
  });

  /**
   * DELETE /conversations/:id/messages/:messageId
   * "Unsend" — soft delete: clears the body and stamps deleted_at.
   */
  router.delete('/conversations/:id/messages/:messageId', async (req, res) => {
    try {
      const result = await messaging.unsendMessage(req.params.id, req.params.messageId, req.user.sub);
      if (result.notFound) return res.status(404).json({ error: 'Message not found.' });

      return res.json(result.data);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to unsend message.' });
    }
  });

  /**
   * PUT /conversations/:id/messages/:messageId/react
   * Body: { emoji } — sets this user's reaction on a message (any emoji
   * string, e.g. an emoji character); omit/null emoji to remove it.
   */
  router.put('/conversations/:id/messages/:messageId/react', async (req, res) => {
    try {
      const convo = await messaging.getConversationForParticipant(req.params.id, req.user.sub);
      if (!convo) return res.status(404).json({ error: 'Conversation not found.' });

      await messaging.reactToMessage(req.params.messageId, req.user.sub, req.body.emoji);
      return res.json({ ok: true });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to react to message.' });
    }
  });
}

module.exports = attachMessagingRoutes;
