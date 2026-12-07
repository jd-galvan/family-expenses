export async function fetchWithSession(url, options) {
  const response = await fetch(url, options);
  if (response.status === 401) window.location.replace("/");
  return response;
}
