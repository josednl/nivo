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
  const author = authSession('like-author@example.com', 'Like Author');
  const viewer = authSession('like-viewer@example.com', 'Like Viewer');

  const postQ = `mutation { createPost(input: { content: "like target post" }) { id } }`;
  const postR = graphql(author.cookie, postQ);
  check(postR, { 'post created': (r) => r.status === 200 && !JSON.parse(r.body).errors });
  const postId = JSON.parse(postR.body).data.createPost.id;

  return { BASE_URL, viewerCookie: viewer.cookie, postId };
}

export default function (data) {
  const q = `mutation { like(input: { postId: "${data.postId}" }) { postId likeCount } }`;
  const res = graphql(data.viewerCookie, q);
  check(res, {
    'like 200': (r) => r.status === 200,
    'like no errors': (r) => !JSON.parse(r.body).errors,
    'like returns likeCount': (r) => JSON.parse(r.body).data.like.likeCount >= 0,
  });
  sleep(1);
}
