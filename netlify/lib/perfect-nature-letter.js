// The email that carries a person's copy of Perfect Nature.
exports.copyLetter = (guideUrl, pdfUrl) => ({
  subject: 'Perfect Nature, your copy',
  html: `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#FAF7F0;">
<span style="display:none;max-height:0;overflow:hidden;font-size:0;color:#FAF7F0;">A meditation of the heart, to read here or to print.</span>
<div style="max-width:560px;margin:0 auto;padding:0 0 40px;">
<a href="${guideUrl}"><img src="https://dreamcoherence.com/pn-assets/og.jpg" alt="Perfect Nature. A meditation of the heart." width="560" style="display:block;width:100%;height:auto;border:0;"></a>
<div style="padding:32px 24px 0;">
<p style="margin:0 0 1.3em 0;font-size:19px;line-height:1.6;color:#1C1509;font-family:'EB Garamond',Georgia,serif;">Here is your copy of Perfect Nature.</p>
<p style="margin:0 0 1.3em 0;font-size:19px;line-height:1.6;color:#1C1509;font-family:'EB Garamond',Georgia,serif;"><a href="${guideUrl}" style="color:#1C1509;text-decoration:underline;">Open the guide</a><br><a href="${pdfUrl}" style="color:#1C1509;text-decoration:underline;">Download the PDF</a>, sixteen pages, if you would rather print it.</p>
<p style="margin:0 0 1.3em 0;font-size:19px;line-height:1.6;color:#1C1509;font-family:'EB Garamond',Georgia,serif;">Near the end there is a practice to begin with. It takes twenty-one minutes. If you have only one minute tonight, sit down, rest your attention in the heart, and be awake in the pause after each breath.</p>
<p style="margin:0 0 1.3em 0;font-size:19px;line-height:1.6;color:#1C1509;font-family:'EB Garamond',Georgia,serif;">We also have Seven Nights, a free practice in seven letters, one each afternoon for a week. <a href="https://dreamcoherence.com/#transmissions" style="color:#1C1509;text-decoration:underline;">You can begin it here</a>.</p>
<p style="margin:36px 0 0;padding-top:18px;border-top:1px solid rgba(115,83,45,0.25);font-family:'EB Garamond',Georgia,serif;font-size:15px;line-height:1.5;color:#6B5A3C;">You asked for this at dreamcoherence.com, and we will write to you now and then. <a href="{{UNSUB_URL}}" style="color:#6B5A3C;">Unsubscribe</a><br>The painting is Frederic Edwin Church, El Rio de Luz, 1877. National Gallery of Art, Washington.</p>
</div></div></body></html>`,
});
