# -*- coding: utf-8 -*-
"""Generate a phone-scan QR code for the temporary public link."""
import qrcode
from qrcode.constants import ERROR_CORRECT_M
from PIL import Image, ImageDraw, ImageFont

URL = "https://crisuki.github.io/chongzhuang-quiz/"

qr = qrcode.QRCode(version=None, error_correction=ERROR_CORRECT_M, box_size=14, border=4)
qr.add_data(URL)
qr.make(fit=True)
img = qr.make_image(fill_color="#0b4f47", back_color="#ffffff").convert("RGB")

# Put it on a simple card with a title and hint.
W = 760
H = 920
card = Image.new("RGB", (W, H), "#eef3f1")
d = ImageDraw.Draw(card)
d.rounded_rectangle((40, 40, W - 40, H - 40), radius=36, fill="#ffffff")
font_big = ImageFont.truetype(r"C:\Windows\Fonts\msyhbd.ttc", 46)
font_small = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 24)
d.text((W // 2, 105), "充装刷题", font=font_big, fill="#0d5a52", anchor="mm")
qsize = 560
qimg = img.resize((qsize, qsize), Image.LANCZOS)
card.paste(qimg, ((W - qsize) // 2, 150))
d.text((W // 2, 760), "微信 / 手机浏览器扫码打开", font=font_small, fill="#223a33", anchor="mm")
d.text((W // 2, 808), "打开后点右上角“…”，选“在浏览器中打开”", font=font_small, fill="#687b75", anchor="mm")
d.text((W // 2, 856), "再“添加到主屏幕”即可离线使用", font=font_small, fill="#687b75", anchor="mm")
card.save("充装刷题-手机扫码.png", "PNG")
print("saved 充装刷题-手机扫码.png", card.size)
