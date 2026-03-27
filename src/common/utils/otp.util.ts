export function generateOtp(): { code: string; createdAt: Date } {
  return {
    code: Math.floor(100000 + Math.random() * 900000).toString(),
    //code: '123456',
    createdAt: new Date(),
  };
}
