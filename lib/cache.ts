import NodeCache from "node-cache";



// extend ttl to 5 minutes for query results since they may be more expensive to compute
const queryCache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

export default queryCache;
