// The worker runs as its own process, so it can't call socket.io directly.
// Instead it PUBLISHes status updates on this Redis channel, and the API
// process SUBSCRIBEs and re-broadcasts them to connected dashboards.
const STATUS_CHANNEL = 'post-status-updates';

module.exports = { STATUS_CHANNEL };
