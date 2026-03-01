export interface CartBookInput {
  id: string;
  title: string;
  author: string;
  price: number;
  coverTone: string;
}

export interface CartItem extends CartBookInput {
  quantity: number;
}
