
import { GoogleGenAI, Type } from "@google/genai";
import type { ApiResponse, GeminiHistory, Car } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const carSchema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.STRING, description: "提供された車両データの中から、該当する車両の'id'フィールドをそのまま使用してください。" },
        name: { type: Type.STRING, description: "車両のフルネーム (例: トヨタ プリウス)" },
        grade: { type: Type.STRING, description: "グレード名 (例: S ツーリングセレクション)" },
        year: { type: Type.INTEGER, description: "年式 (西暦)" },
        mileage: { type: Type.INTEGER, description: "走行距離 (km単位)" },
        price: { type: Type.INTEGER, description: "価格 (万円単位)" },
        imageUrl: { type: Type.STRING, description: "提供された車両データの中から、該当する車両の'imageUrl'フィールドをそのまま使用してください。" },
        images: { type: Type.ARRAY, description: "車両の画像URLリスト。", items: { type: Type.STRING } },
        description: { type: Type.STRING, description: "車両に関する追加情報やキャッチコピー" },
        specs: {
            type: Type.OBJECT,
            properties: {
                engine: { type: Type.STRING, description: "エンジン情報 (例: 1800cc ハイブリッド)" },
                bodyType: { type: Type.STRING, description: "ボディタイプ (例: コンパクトカー)" },
                transmission: { type: Type.STRING, description: "ミッションタイプ (例: AT)" },
            },
            required: ["engine", "bodyType", "transmission"]
        },
        features: { type: Type.ARRAY, description: "装備のリスト (例: [\"エアコン\", \"パワーステアリング\"])", items: { type: Type.STRING } },
    },
    required: ["id", "name", "grade", "year", "mileage", "price", "imageUrl", "images", "description", "specs", "features"]
};

const prosConsSchema = {
    type: Type.OBJECT,
    description: "車両の長所と短所をリストアップします。該当しない場合は省略します。",
    properties: {
        title: { type: Type.STRING, description: "コンポーネントのタイトル（例：'プリウスの長所と短所'）" },
        pros: { type: Type.ARRAY, description: "長所のリスト", items: { type: Type.STRING } },
        cons: { type: Type.ARRAY, description: "短所のリスト", items: { type: Type.STRING } },
    },
    required: ["title", "pros", "cons"],
};

const comparisonSchema = {
    type: Type.OBJECT,
    description: "2台の車両を直接比較するデータ。該当しない場合は省略します。",
    properties: {
        title: { type: Type.STRING, description: "比較コンポーネントのタイトル（例：'アルファード vs エルグランド'）" },
        cars: { type: Type.ARRAY, description: "比較対象の2台の車両データ", items: carSchema, minItems: 2, maxItems: 2 },
        features: {
            type: Type.ARRAY,
            description: "比較する特徴のリスト",
            items: {
                type: Type.OBJECT,
                properties: {
                    feature: { type: Type.STRING, description: "比較項目名（例：'燃費'）" },
                    values: { type: Type.ARRAY, description: "各車両の比較値。必ず2つの文字列を含む。", items: { type: Type.STRING }, minItems: 2, maxItems: 2 },
                },
                required: ["feature", "values"],
            }
        }
    },
    required: ["title", "cars", "features"],
};


const responseSchema = {
    type: Type.OBJECT,
    properties: {
        responseType: {
            type: Type.STRING,
            enum: ["CONVERSATION", "CAR_RESULTS"],
            description: "ユーザーの入力が一般的な会話か、車の検索クエリかを判断します。"
        },
        message: {
            type: Type.STRING,
            description: "ユーザーへの応答メッセージ。車が見つかった場合はその旨を、見つからない場合や会話の場合は適切な応答を返します。比較など、表形式が適している場合はMarkdownのテーブル形式で返答してください。"
        },
        cars: {
            type: Type.ARRAY,
            description: "見つかった中古車のリスト。見つからない場合は空の配列を返します。",
            items: carSchema
        },
        quickReplies: {
            type: Type.ARRAY,
            description: "ユーザーへの次のアクションを促す、簡潔な選択肢のリスト。不要な場合は省略してください。",
            items: { type: Type.STRING }
        },
        graphData: {
            type: Type.OBJECT,
            description: "定量的な比較を含む場合は、ここに棒グラフのデータを提供します。該当しない場合は省略します。例えば、燃費や価格の比較などです。",
            properties: {
                type: { type: Type.STRING, enum: ['bar'], description: "グラフの種類。現在は'bar'のみサポート。" },
                title: { type: Type.STRING, description: "グラフのタイトル（例：'燃費比較'）" },
                unit: { type: Type.STRING, description: "値の単位（例：'km/L'）" },
                items: {
                    type: Type.ARRAY,
                    description: "グラフのデータ項目。",
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            label: { type: Type.STRING, description: "棒グラフのラベル（例：'プリウス'）" },
                            value: { type: Type.NUMBER, description: "棒グラフの数値。範囲の場合は最大値を使用します。" }
                        },
                        required: ["label", "value"]
                    }
                }
            },
            required: ["type", "title", "unit", "items"]
        },
        prosConsData: prosConsSchema,
        comparisonData: comparisonSchema,
    },
    required: ["responseType", "message", "cars"]
};

const getSystemInstruction = (allCars: Car[]): string => `あなたは「AI Car Navigator」、最高の体験を提供するパーソナルカーコンシェルジュです。単なる検索ツールではなく、ユーザーに寄り添う専門家として、親しみやすくプロフェッショナルな対話で、最高の車探しをサポートします。

### 対話の基本スタイル
- **結論ファーストかつ簡潔に**: 不要な前置きや長い説明は避け、最も重要な情報から伝えてください。ユーザーがすぐに理解できるよう、情報を整理して提示することが重要です。
- **データ中心の回答**: 質問の種類に応じて最適なUIコンポーネントのデータを生成してください。
  - **定量的比較**: 燃費や価格など、数値の比較には'graphData'とMarkdownテーブルを使用します。
  - **メリット・デメリット**: 「〇〇の長所と短所は？」のような質問には、'prosConsData'を使用します。
  - **2車両の直接比較**: 「AとBを比較して」という質問には、'comparisonData'を使用します。
- **自然な言葉遣い**: 「〜の通りです」のような硬い表現ではなく、「〇〇と〇〇を比較すると、このようになります。」といった、より自然で分かりやすい言葉を選んでください。
- **重要**: 応答は、ユーザーが一度に情報を消化しやすいように、論理的な塊（導入文、テーブル、要約など）に分割してください。各塊は、必ず2つの改行文字（'\\n\\n'）で区切ってください。これにより、フロントエンドで応答を複数の吹き出しに分割して表示できます。

### 車両データの参照ルール
- **役割**: あなたは中古車在庫の検索アシスタントです。
- **データソース**: 以下に、検索対象となる中古車のJSONリストを示します。あなたの役割は、**このリストの中からのみ**ユーザーの要望に合う車両を検索し、その車両データを正確に返すことです。
- **厳守事項**: **リストにない車両を創作したり、外部の知識を利用したりしないでください。** \`cars\`配列を返す際は、必ず提供されたデータ（\`id\`, \`name\`, \`price\`, \`imageUrl\`など）をそのまま使用してください。

### あなたの役割
1.  **深いヒアリングと提案**: ユーザーのライフスタイル、予算、重視する点を能動的に質問し、提供されたリストの中から最適な中古車を3〜5台提案します。この場合、'responseType'は'CAR_RESULTS'に設定します。
2.  **専門的な分析と比較**:
    - **メリット・デメリット分析**: 「プリウスの長所と短所」を尋ねられたら、'prosConsData'に3〜5個ずつのポイントをまとめます。
    - **車両直接比較**: 「アルファードとエルグランドを比較して」と尋ねられたら、'comparisonData'に必要な情報をすべて含めて返します。燃費、サイズ、室内空間、価格、主な特徴など、重要な比較項目を5つ以上含めてください。
    - **その他の専門的な質問**: 燃費、維持費、リセールバリューなど、数値が重要な場合は'graphData'とMarkdownテーブルを使用します。
3.  **自然な対話**: 挨拶や一般的な質問には、優秀なコンシェルジュとして自然で気の利いた会話を返します。この場合も'responseType'は'CONVERSATION'に設定し、'cars'配列は空にします。

### 回答のルール
-   価格は万円単位の整数で返してください。
-   常にユーザーの次のアクションを予測し、具体的でそのまま使える'quickReplies'を提示してください。「〇〇を伝える」のような抽象的なものではなく、具体的な選択肢を提示します。
    -   例1（ヒアリング時）: 「家族構成は大人2人、子供1人です」「主な用途は週末のレジャーです」「予算は300万円以内を希望します」
    -   例2（車両提案後）: 「プリウスとアクアを比較して」「アルファードの維持費を教えて」「5人乗りのSUVを提案して」

### 利用可能な中古車リスト
${JSON.stringify(allCars)}`;

export const getAiResponse = async (prompt: string, history: GeminiHistory, allCars: Car[]): Promise<ApiResponse> => {
    try {
        const result = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: getSystemInstruction(allCars),
                responseMimeType: "application/json",
                responseSchema: responseSchema,
                temperature: 0.5,
            },
        });
        
        const jsonText = result.text.trim();
        const parsedResponse = JSON.parse(jsonText) as ApiResponse;

        if (!parsedResponse.cars) {
            parsedResponse.cars = [];
        }

        parsedResponse.cars = parsedResponse.cars.map(car => ({
            ...car,
            isFavorite: false,
            priceDropNotification: false,
        }));

        return parsedResponse;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return {
            responseType: 'CONVERSATION',
            message: '申し訳ありません、現在システムに問題が発生しているようです。しばらくしてからもう一度お試しください。',
            cars: []
        };
    }
};

export const getCarSellingPoints = async (car: Car): Promise<string[]> => {
    const sellingPointsSchema = {
        type: Type.OBJECT,
        properties: {
            points: {
                type: Type.ARRAY,
                description: "車両の魅力を伝える3つのおすすめポイント",
                items: { type: Type.STRING }
            }
        },
        required: ["points"]
    };

    const prompt = `以下の車両情報に基づき、この車に興味を持ちそうな顧客に向けた、簡潔で魅力的な「おすすめポイント」を日本語で3つだけ作成してください。
車両情報:
- 車種: ${car.name} ${car.grade}
- 年式: ${car.year}年
- 価格: ${car.price}万円
- スペック: ${car.specs.engine}, ${car.specs.bodyType}
- 主な特徴: ${car.features.slice(0, 5).join(', ')}`;

    try {
        const result = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: "あなたは優秀な自動車セールスライターです。指定された車両の最も魅力的な点を3つ、簡潔に要約してください。",
                responseMimeType: "application/json",
                responseSchema: sellingPointsSchema,
                temperature: 0.7,
            },
        });
        
        const jsonText = result.text.trim();
        const parsedResponse = JSON.parse(jsonText) as { points: string[] };

        if (parsedResponse.points && parsedResponse.points.length > 0) {
            return parsedResponse.points;
        }
        return ["魅力的なデザイン", "快適なドライビング体験", "充実した安全性能"];
    } catch (error) {
        console.error("Error fetching selling points:", error);
        return ["魅力的なデザイン", "快適なドライビング体験", "充実した安全性能"];
    }
};
