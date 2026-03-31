import prisma from "@/lib/prisma";

/**
 * 将标题/输入转换为 slug
 * 规则：
 * 1. 转小写
 * 2. 空格转为 -
 * 3. 保留：英文、数字、中文、-
 * 4. 去除多余符号
 * 5. 多个 - 合并为一个
 * 6. 去掉首尾 -
 */
export function slugify(input: string): string {
    return input
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-") // 空格 -> -
        .replace(/[^\w\u4e00-\u9fa5-]/g, "") // 去掉特殊字符
        .replace(/-+/g, "-") // 多个 - 合并
        .replace(/^-|-$/g, ""); // 去掉首尾 -
}

/**
 * 生成唯一 slug
 * 逻辑：
 * 1. 先生成基础 slug
 * 2. 如果不存在，直接返回
 * 3. 如果存在，则追加 -2、-3、-4 ...
 */
export async function generateUniqueArticleSlug(
    rawInput: string
): Promise<string> {
    let baseSlug = slugify(rawInput);

    // 如果标题处理后为空，使用默认值
    if (!baseSlug) {
        baseSlug = "article";
    }

    let slug = baseSlug;
    let counter = 2;

    while (true) {
        const existed = await prisma.article.findUnique({
            where: { slug },
            select: { id: true },
        });

        // 不存在则直接返回
        if (!existed) {
            return slug;
        }

        // 已存在则递增
        slug = `${baseSlug}-${counter}`;
        counter++;
    }
}