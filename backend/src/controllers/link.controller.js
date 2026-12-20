const linkService = require('../services/link.service');
const { asyncHandler } = require('../utils/errors');

const createLink = asyncHandler(async (req, res) => {
  const link = await linkService.createLink({
    userId: req.user.id,
    ...req.body,
  });

  res.status(201).json({
    success: true,
    link,
  });
});

const listLinks = asyncHandler(async (req, res) => {
  const result = await linkService.listLinks({
    userId: req.user.id,
    ...req.query,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});

const getLink = asyncHandler(async (req, res) => {
  const link = await linkService.getLinkById(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    link,
  });
});

const updateLink = asyncHandler(async (req, res) => {
  const link = await linkService.updateLink(req.user.id, req.params.id, req.body);

  res.status(200).json({
    success: true,
    link,
  });
});

const deleteLink = asyncHandler(async (req, res) => {
  await linkService.deleteLink(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Link deleted successfully',
  });
});

module.exports = {
  createLink,
  listLinks,
  getLink,
  updateLink,
  deleteLink,
};
