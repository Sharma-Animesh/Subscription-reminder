export function getUser(req, res) {
  if (req.params.id !== req.user.id) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  res.json({ success: true, data: req.user });
}
