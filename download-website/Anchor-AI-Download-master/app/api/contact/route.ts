import { NextResponse } from "next/server";

const HF_API_TOKEN = process.env.NEXT_PUBLIC_HF_API_TOKEN;
const CAPTCHA_API_URL = "https://mrkbcn04-captcha.hf.space";

export async function POST(req: Request) {
  try {
    const {
      name,
      email,
      message,
      captcha_session_id,
      captcha_user_x,
      captcha_user_rot,
    } = await req.json();

    const verifyRes = await fetch(`${CAPTCHA_API_URL}/api/captcha/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${HF_API_TOKEN}`,
      },
      body: JSON.stringify({
        session_id: captcha_session_id,
        user_x: Number(captcha_user_x),
        user_rot: Number(captcha_user_rot),
      }),
    });

    const verifyData = await verifyRes.json();

    if (!verifyRes.ok || !verifyData.success) {
      return NextResponse.json(
        {
          error:
            "CAPTCHA puzzle verification failed. Pattern or position incorrect.",
        },
        { status: 400 },
      );
    }

    // CAPTCHA passed! Process your message here (send email, save to DB, etc)
    console.log(`Received verified message from ${name}: ${message}`);

    return NextResponse.json({
      success: true,
      message: "Message sent successfully!",
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Server error during security check." },
      { status: 500 },
    );
  }
}
