import { videoId, statusFromApi, statusLabel } from "../../lib/youtubeUpload.js";
console.log(videoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3"), videoId("https://youtu.be/dQw4w9WgXcQ?si=x"), videoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), videoId("nope"));
console.log(statusFromApi({status:{privacyStatus:"private"}}), statusFromApi({status:{privacyStatus:"unlisted"}}), statusFromApi({status:{privacyStatus:"public"},snippet:{liveBroadcastContent:"upcoming"}}), statusFromApi({status:{privacyStatus:"public"},snippet:{}}), statusLabel("premiere"));
