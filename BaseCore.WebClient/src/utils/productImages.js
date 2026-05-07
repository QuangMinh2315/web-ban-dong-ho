export const PRODUCT_IMAGE_FALLBACK = '/watches-template/template-preview.png';

const CUSTOM_IMAGE_PREFIXES = ['http://', 'https://', '/uploads/'];

const normalizeProductText = (value) =>
    String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\u0111/g, 'd')
        .replace(/\u0110/g, 'D')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();

const PRODUCT_IMAGE_RULES = [
    { keys: ['rolex submariner', 'yacht-master'], image: '/watches-template/product-j-2.png' },
    { keys: ['omega speedmaster'], image: '/watches-template/product-j-3.png' },
    { keys: ['seiko 5 sports'], image: '/watches-template/product-j-4.png' },
    { keys: ['apple watch series 10'], image: '/watches-template/product-j-5.png' },
    { keys: ['day da'], image: '/watches-template/product-j-6.png' },
    { keys: ['citizen eco-drive bm8475'], image: '/watches-template/product-j-7.png' },
    { keys: ['orient bambino version 4'], image: '/watches-template/product-j-8.png' },
    { keys: ['tissot prx'], image: '/watches-template/product-j-9.png' },
    { keys: ['longines conquest'], image: '/watches-template/product-j-10.png' },
    { keys: ['casio g-shock'], image: '/watches-template/product-j-11.png' },
    { keys: ['garmin forerunner'], image: '/watches-template/product-j-12.png' },
    { keys: ['fossil carlie'], image: '/watches-template/product-j-13.png' },
    { keys: ['seiko presage'], image: '/watches-template/product-j-14.png' },
    { keys: ['citizen l eco-drive'], image: '/watches-template/product-j-15.png' },
    { keys: ['orient sun and moon'], image: '/watches-template/product-j-16.png' },
    { keys: ['tissot le locle'], image: '/watches-template/product-j-17.png' },
    { keys: ['casio mtp'], image: '/watches-template/product-j-18.png' },
    { keys: ['bo doi citizen quartz'], image: '/watches-template/product-j-19.png' },
    { keys: ['bo doi orient bambino'], image: '/watches-template/product-j-20.png' },
    { keys: ['apple watch se'], image: '/watches-template/product-j-21.png' },
    { keys: ['garmin instinct'], image: '/watches-template/product-j-22.png' },
    { keys: ['hop xoay dong ho'], image: '/watches-template/product-j-23.png' },
    { keys: ['hop dung dong ho'], image: '/watches-template/product-j-24.png' },
];

export const getProductImage = (product) => {
    const imageUrl = product?.imageUrl || '';

    if (CUSTOM_IMAGE_PREFIXES.some((prefix) => imageUrl.startsWith(prefix))) {
        return imageUrl;
    }

    const sourceText = normalizeProductText(`${product?.name} ${product?.manufacturer?.name}`);
    const matchedRule = PRODUCT_IMAGE_RULES.find((rule) =>
        rule.keys.some((key) => sourceText.includes(key))
    );

    return matchedRule?.image || imageUrl || PRODUCT_IMAGE_FALLBACK;
};
