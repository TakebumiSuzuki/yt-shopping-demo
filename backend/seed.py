"""動作確認用のシードデータ投入スクリプト。

    cd backend && uv run python seed.py

既存の cases を全削除してから入れ直す。開発中に画面を作るための道具であり、
本番で使うものではない。
"""

from datetime import UTC, datetime, timedelta

from app import create_app
from app.extensions import db
from app.models import Case, VerdictType

# (video_url, ambiguity, initial_verdict, author, final_verdict, reasoning, responder)
# final_verdict が None の行は「未回答」。画面の [Answer] バッジの確認に使う。
ROWS: list[tuple[str, str, str, str, str | None, str | None, str | None]] = [
    (
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "At @12:15 the creator demonstrates a blender, but the linked product is a knife set "
        "from the same brand. The brand matches, yet the item on screen does not.",
        "BRAND_MATCH",
        "alice@example.com",
        "BRAND_MATCH",
        "The linked item shares the brand shown on screen, which is sufficient for Brand Match. "
        "The product does not need to be the exact item demonstrated.",
        "gs.mary@example.com",
    ),
    (
        "https://youtu.be/M7lc1UVf-VE",
        "Cooking channel, but the linked product is a phone tripod used to film the recipe. "
        "It is never shown on camera. Is off-camera equipment still relevant?",
        "PRODUCT_UTILITY",
        "bob@example.com",
        "NOT_RELATED",
        "Equipment used to produce the video is not part of the video's subject matter. "
        "Without on-screen presence or mention, there is no link for the viewer.",
        "gs.mary@example.com",
    ),
    (
        "https://www.youtube.com/shorts/jNQXAC9IVRw",
        "A 30-second short where the creator wears a jacket. The linked product is that jacket, "
        "but it is only visible for about two seconds at @0:04.",
        "BRAND_MATCH",
        "carol@example.com",
        "BRAND_MATCH",
        "Duration of the appearance is not a criterion. The item is identifiable and linked "
        "correctly, so the match holds.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=9bZkp7q19f0",
        "Fitness channel. The linked product is a protein powder that the creator mentions "
        "verbally at @3:40 but never shows. Does a verbal mention count?",
        "PRODUCT_UTILITY",
        "dave@example.com",
        "PRODUCT_UTILITY",
        "A clear verbal mention with the product name is enough. Visual presence is not required "
        "when the reference is unambiguous.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=kJQP7kiw5Fk",
        "Travel vlog with a linked suitcase. The suitcase appears at @1:02:15 and again at "
        "@1:14:30, but the channel is not about gear at all.",
        "CHANNEL_RELEVANCE",
        "erin@example.com",
        "PRODUCT_UTILITY",
        "The suitcase is used in the video for its intended purpose, so Product Utility is the "
        "closer fit. Channel Relevance applies when the tie is to the channel's topic, not to "
        "the video's content.",
        "gs.mary@example.com",
    ),
    (
        "https://youtu.be/JGwWNGJdvx8",
        "Gaming channel links a gaming chair. The chair is the one the creator sits in, visible "
        "in every frame of the webcam overlay.",
        "PRODUCT_UTILITY",
        "frank@example.com",
        "PRODUCT_UTILITY",
        "Continuous on-screen use in the creator's own setup qualifies.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=RgKAFK5djSk",
        "Music video. The linked product is the artist's own merchandise. Nothing in the video "
        "shows the merch, but the channel is the artist's official channel.",
        "CHANNEL_RELEVANCE",
        "grace@example.com",
        "CHANNEL_RELEVANCE",
        "Official artist merchandise on the artist's own channel is tied to the channel identity, "
        "which is exactly what Channel Relevance covers.",
        "gs.mary@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=OPf0YbXqDm0",
        "Makeup tutorial links a foundation. The creator uses a different shade of the same "
        "product line at @5:20. Same product, different SKU.",
        "BRAND_MATCH",
        "alice@example.com",
        "BRAND_MATCH",
        "A different variant of the same product line is still the same brand and product family.",
        "gs.john@example.com",
    ),
    (
        "https://youtu.be/fJ9rUzIMcZQ",
        "Documentary about a factory. The linked product is made by that factory but is never "
        "shown. The video is journalistic, not promotional.",
        "NOT_RELATED",
        "bob@example.com",
        "NOT_RELATED",
        "Editorial coverage of a manufacturer does not create a product link. The item itself "
        "must appear or be referenced.",
        "gs.mary@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=CevxZvSJLk8",
        "Unboxing video with eight products linked. Six appear on screen; two are accessories "
        "mentioned only in the description.",
        "NOT_RELATED",
        "carol@example.com",
        "NOT_RELATED",
        "Items that appear only in the description have no in-video basis. The two accessories "
        "should be unlinked; the other six are fine.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=YqeW9_5kURI",
        "Tech review of a laptop. The linked product is a laptop stand from a different brand, "
        "shown in the background at @8:12.",
        "PRODUCT_UTILITY",
        "dave@example.com",
        "NOT_RELATED",
        "Background props are not the subject of the review. Incidental visibility is not use.",
        "gs.mary@example.com",
    ),
    (
        "https://youtu.be/60ItHLz5WEA",
        "Recipe video links a specific brand of olive oil. The bottle label is blurred, but the "
        "creator names the brand out loud at @2:05.",
        "BRAND_MATCH",
        "erin@example.com",
        "BRAND_MATCH",
        "A spoken brand name is as valid as a visible label.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=3JZ_D3ELwOQ",
        "Sports highlights compilation. The linked product is a jersey worn by a player in the "
        "footage. The channel does not sell or endorse it.",
        "CHANNEL_RELEVANCE",
        "frank@example.com",
        "NOT_RELATED",
        "Merchandise worn by a third party in licensed footage is not a link the channel can "
        "claim. There is no relationship between the seller and the video.",
        "gs.mary@example.com",
    ),
    (
        "https://www.youtube.com/shorts/hT_nvWreIhg",
        "Short showing a kitchen gadget in use for the entire clip. The link points to a bundle "
        "that contains the gadget plus three unrelated items.",
        "PRODUCT_UTILITY",
        "grace@example.com",
        "PRODUCT_UTILITY",
        "A bundle containing the demonstrated item is acceptable as long as the item is the "
        "main component.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=e-ORhEE9VVg",
        "Car review. Linked product is a dashcam installed off camera before filming. The "
        "creator refers to 'my dashcam footage' at @4:50 but the device is never shown.",
        "PRODUCT_UTILITY",
        "alice@example.com",
        "PRODUCT_UTILITY",
        "Footage produced by the device is shown in the video, which is a form of on-screen "
        "presence for that product.",
        "gs.mary@example.com",
    ),
    (
        "https://youtu.be/2Vv-BfVoq4g",
        "Live stream archive over three hours. The linked microphone is visible for the whole "
        "stream but never discussed.",
        "PRODUCT_UTILITY",
        "bob@example.com",
        "PRODUCT_UTILITY",
        "The microphone is in continuous use throughout, which satisfies utility even without "
        "commentary.",
        "gs.john@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=lp-EO5I60KA",
        "Craft channel links a glue brand. At @6:30 the creator says she switched away from that "
        "brand because it did not work well. Negative mention.",
        "BRAND_MATCH",
        "carol@example.com",
        "BRAND_MATCH",
        "The criteria do not distinguish positive from negative sentiment. The brand is named and "
        "shown, so the match stands.",
        "gs.mary@example.com",
    ),
    (
        "https://www.youtube.com/watch?v=tt2k8PGm-TI",
        "Podcast episode, audio only with a static image. The linked product is a book discussed "
        "for twenty minutes.",
        "PRODUCT_UTILITY",
        "dave@example.com",
        "PRODUCT_UTILITY",
        "Sustained discussion is enough for audio-first formats. A static image does not weaken "
        "the link.",
        "gs.john@example.com",
    ),
    (
        "https://youtu.be/ktvTqknDobU",
        "Pet channel links a dog food brand. The dog eats from an unbranded bowl at @0:45; the "
        "bag is visible for one frame at @0:47.",
        "BRAND_MATCH",
        "erin@example.com",
        None,
        None,
        None,
    ),
    (
        "https://www.youtube.com/watch?v=7wtfhZwyrcc",
        "Home renovation series. The linked power drill belongs to a contractor who appears in "
        "the video, not to the creator. Does ownership matter?",
        "PRODUCT_UTILITY",
        "frank@example.com",
        None,
        None,
        None,
    ),
    (
        "https://www.youtube.com/shorts/1G4isv_Fylg",
        "Fashion short. The outfit is thrifted and the linked product is a visually similar item "
        "from a retailer. Not the same item, but nearly identical.",
        "NOT_RELATED",
        "grace@example.com",
        None,
        None,
        None,
    ),
    (
        "https://youtu.be/pRpeEdMmmQ0",
        "Educational video about photosynthesis links a plant grow light. Topically adjacent but "
        "the light never appears and is not mentioned.",
        "CHANNEL_RELEVANCE",
        "alice@example.com",
        None,
        None,
        None,
    ),
    (
        "https://www.youtube.com/watch?v=SlPhMPnQ58k",
        "Comedy sketch where a product is used as a prop in a joke at @1:30. The product is "
        "real and linked, but the context is mocking.",
        "PRODUCT_UTILITY",
        "bob@example.com",
        None,
        None,
        None,
    ),
    (
        "https://www.youtube.com/watch?v=09R8_2nJtjg",
        "Compilation of clips from other creators. One clip at @3:12 features a product that "
        "the uploading channel has linked. The uploader did not film it.",
        "NOT_RELATED",
        "carol@example.com",
        None,
        None,
        None,
    ),
    (
        "https://youtu.be/QcIy9NiNbmo",
        "Long-form interview. The guest wears a watch that is linked. The host's channel is "
        "about business, not accessories, and the watch is visible at @22:40 and @48:05.",
        "CHANNEL_RELEVANCE",
        "dave@example.com",
        None,
        None,
        None,
    ),
    (
        "https://www.youtube.com/watch?v=uelHwf8o7_U",
        "Product appears in the thumbnail but not in the video itself. The link matches the "
        "thumbnail. Is the thumbnail part of the video for this purpose?",
        "NOT_RELATED",
        "erin@example.com",
        None,
        None,
        None,
    ),
]


def main() -> None:
    app = create_app()
    with app.app_context():
        deleted = db.session.query(Case).delete()
        print(f"deleted {deleted} existing rows")

        # 一覧の並び替えを確認できるよう、投稿日時を 1 件ずつずらして作る。
        now = datetime.now(UTC)

        for offset, row in enumerate(ROWS):
            url, ambiguity, initial, author, final, reasoning, responder = row
            created_at = now - timedelta(days=len(ROWS) - offset, hours=offset % 7)

            case = Case(
                video_url=url,
                ambiguity=ambiguity,
                initial_verdict=VerdictType(initial),
                author_email=author,
                created_at=created_at,
                final_verdict=VerdictType(final) if final else None,
                reasoning=reasoning,
                responder_email=responder,
                # 回答は投稿の 2 日後という想定にしておく。
                answered_at=created_at + timedelta(days=2) if final else None,
            )
            db.session.add(case)

        db.session.commit()
        answered = sum(1 for r in ROWS if r[4])
        print(f"inserted {len(ROWS)} rows ({answered} answered, {len(ROWS) - answered} unanswered)")


if __name__ == "__main__":
    main()
