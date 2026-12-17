import { BadRequestError, NotFoundError } from "routing-controllers"
import { DeepPartial, Not } from "typeorm"
import { Tag } from "../../../entities/relearn/Tag"
import TagRepository from "../../../repositories/relearn/TagRepository"

export class TagService {
  constructor(private tagRepo = TagRepository) {}

  async saveTag(params: { data: Tag; userId: number }) {
    const { data, userId } = params
    data.name = data.name.trim()

    if (data.id) {
      const isOwner = await this.tagRepo.exists({
        where: {
          id: data.id,
          userId: userId,
        },
      })
      if (!isOwner) {
        throw new BadRequestError("User does not own this tag.")
      }
    }
    const nameExists = await this.tagRepo.findOne({
      where: {
        name: data.name,
        userId: userId,
        id: Not(data.id),
      },
    })
    if (nameExists) {
      throw new BadRequestError("Tag name must be unique.")
    }

    const toSave: DeepPartial<Tag> = {
      ...data,
      user: undefined,
      userId,
      resources: undefined,
      resourcesCount: undefined,
      updatedAt: undefined,
    }
    const saved = await this.tagRepo.save(toSave)

    return this.findTagWithCount(saved.id, userId)
  }

  async findTagWithCount(tagId: number, userId: number) {
    const tag = await this.tagRepo.findTagWithCount(tagId, userId)
    if (!tag) {
      throw new NotFoundError("Tag not found.")
    }
    return tag
  }
}
