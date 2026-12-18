import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '20s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

function sessionCookie(res) {
  const c = res.cookies['better-auth.session_token'];
  if (!c || c.length === 0) return undefined;
  return `better-auth.session_token=${c[0].value}`;
}

function postJson(path, body) {
  return http.post(`${BASE_URL}${path}`, JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
  });
}

function signup(email, name, password = 'password123') {
  return postJson('/api/auth/sign-up/email', { email, password, name });
}

function signin(email, password = 'password123') {
  return postJson('/api/auth/sign-in/email', { email, password });
}

function graphql(cookie, query) {
  const headers = { 'Content-Type': 'application/json', Origin: BASE_URL };
  if (cookie) headers['Cookie'] = cookie;
  return http.post(`${BASE_URL}/graphql`, JSON.stringify({ query }), { headers });
}

// Returns { cookie, id }. Logs in (idempotent—can be run multiple times); if the user
// does not exist, it registers them. The cookie is passed on to the VUs via `data`.
function authSession(email, name, password = 'password123') {
  let res = signin(email, password);
  if (res.status !== 200) {
    sleep(1);
    res = signup(email, name, password);
  }
  if (res.status !== 200) {
    sleep(2);
    res = signup(email, name, password);
  }
  check(res, { [`session for ${email}`]: (r) => r.status === 200 });
  const body = JSON.parse(res.body);
  return {
    cookie: sessionCookie(res),
    id: body.user ? body.user.id : undefined,
  };
}

export function setup() {
  const author = authSession('feed-author@example.com', 'Feed Author');
  const viewer = authSession('feed-viewer@example.com', 'Feed Viewer');

 // The viewer follows the author (idempotent: if they were already following, the follow operation
 // returns an error in the response body—though with an HTTP 200 status—and since the edge already
 // exists, the feed continues to function as expected).
  const followQ = `mutation { follow(input: { followingId: "${author.id}" }) { followerId followingId } }`;
  const followRes = graphql(viewer.cookie, followQ);
  check(followRes, { 'follow ok': (r) => r.status === 200 });

  // The author creates posts (different content for each run).
  for (let j = 0; j < 5; j++) {
    const q = `mutation { createPost(input: { content: "feed load post ${j}" }) { id } }`;
    const r = graphql(author.cookie, q);
    check(r, { 'post created': (rr) => rr.status === 200 && !JSON.parse(rr.body).errors });
  }

  return { BASE_URL, viewerCookie: viewer.cookie };
}

export default function (data) {
  const q = `query { feed(limit: 20, offset: 0) { id authorId createdAt } }`;
  const res = graphql(data.viewerCookie, q);
  check(res, {
    'feed 200': (r) => r.status === 200,
    'feed no errors': (r) => !JSON.parse(r.body).errors,
    'feed returns posts': (r) => JSON.parse(r.body).data.feed.length > 0,
  });
  sleep(1);
}
